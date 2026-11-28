
package com.example.doc_assistant.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

@Service
public class ChatService {

    private final ChatClient chatClient;
    private final VectorStore vectorStore;

    public ChatService(
            ChatClient.Builder builder,
            VectorStore vectorStore) {

        this.chatClient = builder.build();
        this.vectorStore = vectorStore;
    }

    public ChatResult askQuestion(String question) {

        // 1. Retrieve relevant document chunks
        List<Document> documents = vectorStore.similaritySearch(
                SearchRequest.builder()
                        .query(question)
                        .topK(3)
                        .build()
        );

        if (documents == null || documents.isEmpty()) {
            return new ChatResult(
                    "I couldn't find relevant information in the uploaded documents.",
                    List.of()
            );
        }

        // 2. Extract document context
        String context = documents.stream()
                .map(Document::getText)
                .collect(Collectors.joining("\n\n"));

        // 3. Generate answer using LLM
        String answer = chatClient.prompt()
                .system("""
                        You are a document assistant.

                        Answer using only the provided document context.
                        If the answer is unavailable, say so.
                        Do not invent information.
                        """)
                .user("""
                        Document Context:
                        %s

                        User Question:
                        %s
                        """.formatted(context, question))
                .call()
                .content();

        // 4. Extract source metadata
        List<SourceInfo> sources = documents.stream()
                .map(doc -> new SourceInfo(
                        (String) doc.getMetadata().get("source"),
                        doc.getMetadata().get("page")
                ))
                .distinct()
                .toList();

        return new ChatResult(answer, sources);
    }

    public record ChatResult(
            String answer,
            List<SourceInfo> sources
    ) {}

    public record SourceInfo(
            String document,
            Object page
    ) {}
}
