
package com.example.doc_assistant.service;

import org.springframework.ai.vectorstore.SearchRequest;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.UUID;

import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.rendering.PDFRenderer;

import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;


@Service
public class DocumentService {

    private final VectorStore vectorStore;
    private final String tessdataPath;
    private final JdbcTemplate jdbcTemplate;

    public DocumentService(
            VectorStore vectorStore,
            @Value("${app.ocr.tessdata-path}") String tessdataPath, JdbcTemplate jdbcTemplate) {

        this.vectorStore = vectorStore;
        this.tessdataPath = tessdataPath;
        this.jdbcTemplate = jdbcTemplate;
    }

    public int uploadDocument(MultipartFile file) throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IOException("Please upload a valid PDF file");
        }

        if (getUploadedPdfCount() >= 3) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum limit of 3 PDFs reached. Please delete an existing PDF before uploading another."
            );
        }

        String documentId = UUID.randomUUID().toString();

        List<Document> documents = new ArrayList<>();

        try (PDDocument pdf = Loader.loadPDF(file.getBytes())) {

            PDFTextStripper stripper = new PDFTextStripper();
            PDFRenderer renderer = new PDFRenderer(pdf);

            Tesseract tesseract = new Tesseract();
            tesseract.setDatapath(tessdataPath);
            tesseract.setLanguage("eng");
            tesseract.setVariable("preserve_interword_spaces", "1");

            int totalPages = pdf.getNumberOfPages();

            for (int page = 1; page <= totalPages; page++) {

                stripper.setStartPage(page);
                stripper.setEndPage(page);

                String text = stripper.getText(pdf);

                System.out.println("Processing page: " + page);

                // First attempt: normal PDF text extraction
                if (text == null || text.isBlank()) {

                    System.out.println("No PDF text found. Starting OCR...");

                    BufferedImage image =
                            renderer.renderImageWithDPI(page - 1, 300);



                    try {
                        text = extractWithOcr(image, tesseract);
                    } catch (IOException e) {
                        System.err.println(
                                "OCR could not read page " + page);
                        continue;
                    }
                }

                if (text != null && !text.isBlank()) {

                    documents.add(new Document(
                            text,
                            Map.of(
                                    "documentId", documentId,
                                    "source",
                                    file.getOriginalFilename() == null
                                            ? "unknown.pdf"
                                            : file.getOriginalFilename(),
                                    "page", page
                            )
                    ));

                    System.out.println("Page " + page + " extracted successfully.");
                } else {
                    System.out.println("No readable text on page " + page);
                }
            }
        }

        if (documents.isEmpty()) {
            throw new IOException(
                    "No readable text found. The PDF may require better image quality or another OCR language.");
        }

        // Split extracted text into chunks
        TokenTextSplitter splitter = TokenTextSplitter.builder()
                .withChunkSize(800)
                .withMinChunkSizeChars(350)
                .build();

        List<Document> chunks = splitter.apply(documents);

        if (chunks.isEmpty()) {
            throw new IOException(
                    "Document was extracted but no chunks were generated");
        }

        // Generate embeddings and store vectors
        vectorStore.add(chunks);

        System.out.println("Total chunks created: " + chunks.size());

        return chunks.size();
    }

    private String extractWithOcr(
            BufferedImage original,
            Tesseract tesseract) throws IOException {

        BufferedImage grayscale = convertToGrayscale(original);
        BufferedImage binary = convertToBinary(grayscale);

        List<BufferedImage> images = List.of(
                original,
                grayscale,
                binary
        );

        // Try different page segmentation modes.
        // 6 = Assume a single uniform block of text.
        // 11 = Sparse text; find as much text as possible.
        int[] pageModes = {6, 11};

        String bestText = "";
        TesseractException lastException = null;

        for (BufferedImage image : images) {

            for (int mode : pageModes) {

                try {
                    tesseract.setPageSegMode(mode);

                    String result = tesseract.doOCR(image);

                    if (result != null &&
                            result.trim().length() > bestText.length()) {

                        bestText = result.trim();
                    }

                } catch (TesseractException e) {
                    lastException = e;
                }
            }

            // Avoid unnecessary OCR attempts if we have good text.
            if (bestText.length() >= 50) {
                break;
            }
        }

        if (bestText.isBlank() && lastException != null) {
            throw new IOException("Tesseract OCR failed", lastException);
        }

        System.out.println(
                "Best OCR text length: " + bestText.length());

        return bestText;
    }

    private BufferedImage convertToGrayscale(BufferedImage original) {

        int width = original.getWidth();
        int height = original.getHeight();

        BufferedImage grayscale = new BufferedImage(
                width,
                height,
                BufferedImage.TYPE_BYTE_GRAY
        );

        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {

                int rgb = original.getRGB(x, y);

                int red = (rgb >> 16) & 0xff;
                int green = (rgb >> 8) & 0xff;
                int blue = rgb & 0xff;

                int gray = (int) (
                        0.299 * red +
                                0.587 * green +
                                0.114 * blue
                );

                int value = (gray << 16) |
                        (gray << 8) |
                        gray;

                grayscale.setRGB(x, y, 0xff000000 | value);
            }
        }

        return grayscale;
    }

    private BufferedImage convertToBinary(BufferedImage grayscale) {

        int width = grayscale.getWidth();
        int height = grayscale.getHeight();

        int[] histogram = new int[256];

        // Build grayscale histogram
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {

                int gray = grayscale.getRaster().getSample(x, y, 0);
                histogram[gray]++;
            }
        }

        // Calculate Otsu threshold
        int totalPixels = width * height;
        long totalSum = 0;

        for (int i = 0; i < 256; i++) {
            totalSum += (long) i * histogram[i];
        }

        long backgroundSum = 0;
        int backgroundWeight = 0;

        double maximumVariance = 0;
        int threshold = 127;

        for (int i = 0; i < 256; i++) {

            backgroundWeight += histogram[i];

            if (backgroundWeight == 0) {
                continue;
            }

            int foregroundWeight =
                    totalPixels - backgroundWeight;

            if (foregroundWeight == 0) {
                break;
            }

            backgroundSum += (long) i * histogram[i];

            double backgroundMean =
                    (double) backgroundSum / backgroundWeight;

            double foregroundMean =
                    (double) (totalSum - backgroundSum) /
                            foregroundWeight;

            double variance =
                    (double) backgroundWeight *
                            foregroundWeight *
                            Math.pow(backgroundMean - foregroundMean, 2);

            if (variance > maximumVariance) {
                maximumVariance = variance;
                threshold = i;
            }
        }

        BufferedImage binary = new BufferedImage(
                width,
                height,
                BufferedImage.TYPE_BYTE_BINARY
        );

        // Convert grayscale image to black and white
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {

                int gray = grayscale.getRaster().getSample(x, y, 0);

                int rgb = gray < threshold
                        ? 0xff000000
                        : 0xffffffff;

                binary.setRGB(x, y, rgb);
            }
        }

        return binary;
    }


    public List<Document> searchDocuments(String query) {

        SearchRequest searchRequest = SearchRequest.builder()
                .query(query)
                .topK(5)
                .build();

        return vectorStore.similaritySearch(searchRequest);
    }

    private int getUploadedPdfCount() {

        String sql = """
            SELECT COUNT(DISTINCT
                COALESCE(
                    metadata->>'documentId',
                    metadata->>'source'
                )
            )
            FROM vector_store
            """;

        return jdbcTemplate.queryForObject(sql, Integer.class);
    }

}
