package com.social.app;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.social.app.dto.request.LoginRequest;
import com.social.app.dto.request.RegisterRequest;
import com.social.app.dto.request.SendMessageRequest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class SocialAppTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Should successfully authenticate seeded user 'ahmed'")
    public void testLoginSuccess() throws Exception {
        LoginRequest loginRequest = new LoginRequest("ahmed", "password123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").exists())
                .andExpect(jsonPath("$.data.user.username").value("ahmed"));
    }

    @Test
    @DisplayName("Should reject invalid login credentials")
    public void testLoginInvalidCredentials() throws Exception {
        LoginRequest loginRequest = new LoginRequest("ahmed", "wrongpassword");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("Should register new user and reject duplicate registration")
    public void testRegistrationAndDuplicateCheck() throws Exception {
        String uniqueUser = "testuser_" + System.currentTimeMillis();
        RegisterRequest registerRequest = new RegisterRequest();
        registerRequest.setName("Test User");
        registerRequest.setUsername(uniqueUser);
        registerRequest.setEmail(uniqueUser + "@example.com");
        registerRequest.setPassword("password123");
        registerRequest.setConfirmPassword("password123");

        // 1. Register successfully
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.username").value(uniqueUser));

        // 2. Duplicate registration attempt with same username
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("Should execute friend request and messaging lifecycle")
    public void testFriendRequestAndMessagingWorkflow() throws Exception {
        // 1. Login as Ahmed
        LoginRequest ahmedLogin = new LoginRequest("ahmed", "password123");
        MvcResult ahmedRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ahmedLogin)))
                .andExpect(status().isOk())
                .andReturn();

        String ahmedToken = objectMapper.readTree(ahmedRes.getResponse().getContentAsString())
                .get("data").get("token").asText();

        // 2. Search for users
        mockMvc.perform(get("/api/users/search?query=sara")
                        .header("Authorization", "Bearer " + ahmedToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].username").value("sara"));

        // 3. Send message between friends (Ahmed & Sara are pre-seeded friends)
        SendMessageRequest messageRequest = new SendMessageRequest(2L, "Automated test message!");
        mockMvc.perform(post("/api/messages")
                        .header("Authorization", "Bearer " + ahmedToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(messageRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.content").value("Automated test message!"));

        // 4. Fetch conversation history
        mockMvc.perform(get("/api/messages/2")
                        .header("Authorization", "Bearer " + ahmedToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());
    }
}
