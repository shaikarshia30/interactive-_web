package com.social.app.controller;

import com.social.app.dto.response.ApiResponse;
import com.social.app.dto.response.FriendDto;
import com.social.app.dto.response.FriendRequestDto;
import com.social.app.dto.response.UserSummaryDto;
import com.social.app.entity.User;
import com.social.app.repository.UserRepository;
import com.social.app.service.AuthService;
import com.social.app.service.FriendService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;
    private final AuthService authService;
    private final UserRepository userRepository;

    public FriendController(FriendService friendService, AuthService authService, UserRepository userRepository) {
        this.friendService = friendService;
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<FriendDto>>> getFriends() {
        User currentUser = authService.getCurrentAuthenticatedUser();
        List<FriendDto> friends = friendService.getFriends(currentUser);
        return ResponseEntity.ok(ApiResponse.success("Friends list fetched", friends));
    }

    @GetMapping("/requests")
    public ResponseEntity<ApiResponse<Map<String, List<FriendRequestDto>>>> getFriendRequests() {
        User currentUser = authService.getCurrentAuthenticatedUser();
        List<FriendRequestDto> incoming = friendService.getIncomingRequests(currentUser);
        List<FriendRequestDto> outgoing = friendService.getOutgoingRequests(currentUser);

        Map<String, List<FriendRequestDto>> result = new HashMap<>();
        result.put("incoming", incoming);
        result.put("outgoing", outgoing);

        return ResponseEntity.ok(ApiResponse.success("Friend requests fetched", result));
    }

    @PostMapping("/request/{userId}")
    public ResponseEntity<ApiResponse<FriendRequestDto>> sendFriendRequest(@PathVariable("userId") Long userId) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        FriendRequestDto request = friendService.sendFriendRequest(userId, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Friend request sent successfully", request));
    }

    @PutMapping("/requests/{id}/accept")
    public ResponseEntity<ApiResponse<FriendDto>> acceptFriendRequest(@PathVariable("id") Long id) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        FriendDto friendship = friendService.acceptFriendRequest(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Friend request accepted", friendship));
    }

    @PutMapping("/requests/{id}/reject")
    public ResponseEntity<ApiResponse<Void>> rejectFriendRequest(@PathVariable("id") Long id) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        friendService.rejectFriendRequest(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Friend request rejected"));
    }

    @DeleteMapping("/requests/{id}")
    public ResponseEntity<ApiResponse<Void>> cancelFriendRequest(@PathVariable("id") Long id) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        friendService.cancelFriendRequest(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Friend request cancelled"));
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<ApiResponse<Void>> removeFriend(@PathVariable("userId") Long userId) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        friendService.removeFriend(userId, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Friend removed successfully"));
    }

    @GetMapping("/status/{userId}")
    public ResponseEntity<ApiResponse<UserSummaryDto>> getRelationshipStatus(@PathVariable("userId") Long userId) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        User targetUser = userRepository.findById(userId)
                .orElse(null);
        if (targetUser == null) {
            return ResponseEntity.notFound().build();
        }
        UserSummaryDto summary = friendService.enrichWithRelationship(targetUser, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Relationship status fetched", summary));
    }
}
