package com.social.app.controller;

import com.social.app.dto.request.SendMessageRequest;
import com.social.app.dto.response.ApiResponse;
import com.social.app.dto.response.ConversationDto;
import com.social.app.dto.response.MessageDto;
import com.social.app.entity.User;
import com.social.app.service.AuthService;
import com.social.app.service.MessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final MessageService messageService;
    private final AuthService authService;

    public MessageController(MessageService messageService, AuthService authService) {
        this.messageService = messageService;
        this.authService = authService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MessageDto>> sendMessage(@Valid @RequestBody SendMessageRequest request) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        MessageDto message = messageService.sendMessage(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Message sent successfully", message));
    }

    @GetMapping("/{friendId}")
    public ResponseEntity<ApiResponse<List<MessageDto>>> getConversation(@PathVariable("friendId") Long friendId) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        List<MessageDto> messages = messageService.getConversation(friendId, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Conversation fetched", messages));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markMessageAsRead(@PathVariable("id") Long id) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        messageService.markMessageAsRead(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Message marked as read"));
    }

    @PutMapping("/read-all/{friendId}")
    public ResponseEntity<ApiResponse<Void>> markAllMessagesAsRead(@PathVariable("friendId") Long friendId) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        messageService.markAllMessagesAsRead(friendId, currentUser);
        return ResponseEntity.ok(ApiResponse.success("All messages marked as read"));
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<List<ConversationDto>>> getConversations() {
        User currentUser = authService.getCurrentAuthenticatedUser();
        List<ConversationDto> conversations = messageService.getConversations(currentUser);
        return ResponseEntity.ok(ApiResponse.success("Conversations fetched", conversations));
    }
}
