
package com.example.doc_assistant.controller;

import com.example.doc_assistant.service.ChatService;
import com.example.doc_assistant.service.ChatService.ChatResult;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping("/ask")
    public ResponseEntity<?> ask(
            @RequestBody Map<String, String> request) {

        String question = request.get("question");

        if (question == null || question.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Question cannot be empty"));
        }

        ChatResult result = chatService.askQuestion(question);

        return ResponseEntity.ok(Map.of(
                "question", question,
                "answer", result.answer(),
                "sources", result.sources()
        ));
    }
}
