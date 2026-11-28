
package com.example.doc_assistant.service;

import org.springframework.ai.document.Document;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@Service
public class DocumentIngestionService {

    private final VectorStore vectorStore;

    public DocumentIngestionService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
    }

    public int ingestPdf(MultipartFile file) throws IOException {

        // 1. Convert uploaded PDF into a Spring Resource
        byte[] pdfBytes = file.getBytes();

        ByteArrayResource resource = new ByteArrayResource(pdfBytes) {
            @Override
            public String getFilename() {
                return file.getOriginalFilename();
            }
        };

        // 2. Extract text from PDF
        PagePdfDocumentReader pdfReader =
                new PagePdfDocumentReader(resource);

        List<Document> documents = pdfReader.get();

        if (documents.isEmpty()) {
            throw new IllegalArgumentException(
                    "No text could be extracted from this PDF."
            );
        }

        // 3. Split extracted text into smaller chunks
        TokenTextSplitter splitter =
                TokenTextSplitter.builder()
                        .withChunkSize(800)
                        .build();

        List<Document> chunks = splitter.apply(documents);

        if (chunks.isEmpty()) {
            throw new IllegalArgumentException(
                    "No text chunks were generated from this PDF."
            );
        }

        // 4. Generate embeddings and store chunks in PGVector
        vectorStore.write(chunks);

        return chunks.size();
    }
}
