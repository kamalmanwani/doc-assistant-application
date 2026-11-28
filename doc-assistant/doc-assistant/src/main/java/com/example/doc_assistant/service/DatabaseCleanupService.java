
package com.example.doc_assistant.service;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseCleanupService implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseCleanupService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {

        System.out.println("========== DATABASE CLEANUP ==========");

        jdbcTemplate.update("DELETE FROM vector_store");

        System.out.println("Previous PDF documents and embeddings cleared.");

        System.out.println("=======================================");
    }
}
