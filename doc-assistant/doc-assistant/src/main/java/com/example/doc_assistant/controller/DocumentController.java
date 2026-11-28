
package com.example.doc_assistant.controller;

import com.example.doc_assistant.service.DocumentService;

import com.example.doc_assistant.service.RagService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.ai.document.Document;
import java.util.List;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;
    private final RagService ragService;

    public DocumentController(DocumentService documentService, RagService ragService) {
        this.documentService = documentService;
        this.ragService = ragService;
    }


    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> upload(
            @RequestParam("file") MultipartFile file) throws IOException {

        System.out.println("========== UPLOAD API CALLED ==========");

        System.out.println("File name: " + file.getOriginalFilename());
        System.out.println("File size: " + file.getSize());
        System.out.println("Content type: " + file.getContentType());
        System.out.println("Is empty: " + file.isEmpty());

        if (file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Please upload a PDF"));
        }

        String filename = file.getOriginalFilename();

        if (filename == null ||
                !filename.toLowerCase().endsWith(".pdf")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Only PDF files are allowed"));
        }

        try {
            System.out.println("Starting DocumentService...");

            int chunks = documentService.uploadDocument(file);

            System.out.println("DocumentService completed. Chunks: " + chunks);

            return ResponseEntity.ok(Map.of(
                    "message", "Document uploaded successfully",
                    "filename", filename,
                    "chunksCreated", chunks
            ));

        } catch (Exception e) {
            System.err.println("========== UPLOAD FAILED ==========");
            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body(Map.of("message",
                            e.getMessage() != null ? e.getMessage() : "Upload processing failed"));
        }
    }



    @GetMapping("/search")
    public ResponseEntity<List<Map<String, Object>>> search(
            @RequestParam("query") String query) {

        List<Document> results =
                documentService.searchDocuments(query);

        List<Map<String, Object>> response = results.stream()
                .map(document -> Map.<String, Object>of(
                        "id", document.getId(),
                        "content", document.getText(),
                        "metadata", document.getMetadata()
                ))
                .toList();

        return ResponseEntity.ok(response);
    }

    @PostMapping("/ask")
    public ResponseEntity<Map<String, Object>> askQuestion(
            @RequestBody Map<String, String> request) {

        String question = request.get("question");

        if (question == null || question.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Question cannot be empty"));
        }

        Map<String, Object> response =
                ragService.answerQuestion(question);

        return ResponseEntity.ok(response);
    }

}
