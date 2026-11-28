package com.example.doc_assistant;

import java.sql.Connection;
import java.sql.DriverManager;

public class PostgresConnectionTest {

    public static void main(String[] args) {

        String url = "jdbc:postgresql://127.0.0.1:5434/ragdb";
        String username = "raguser";
        String password = "raglocal1234";

        try (Connection connection =
                     DriverManager.getConnection(url, username, password)) {

            System.out.println("PostgreSQL connection successful!");
            System.out.println("Database: " +
                    connection.getCatalog());

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}