package com.social.app.repository;

import com.social.app.entity.FriendRequest;
import com.social.app.entity.RequestStatus;
import com.social.app.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {

    List<FriendRequest> findByReceiverAndStatusOrderByCreatedAtDesc(User receiver, RequestStatus status);

    List<FriendRequest> findBySenderAndStatusOrderByCreatedAtDesc(User sender, RequestStatus status);

    Optional<FriendRequest> findBySenderAndReceiverAndStatus(User sender, User receiver, RequestStatus status);

    @Query("SELECT fr FROM FriendRequest fr WHERE fr.status = :status AND " +
           "((fr.sender = :u1 AND fr.receiver = :u2) OR (fr.sender = :u2 AND fr.receiver = :u1))")
    Optional<FriendRequest> findRequestBetweenUsers(@Param("u1") User u1, @Param("u2") User u2, @Param("status") RequestStatus status);

    @Query("SELECT fr FROM FriendRequest fr WHERE " +
           "((fr.sender = :u1 AND fr.receiver = :u2) OR (fr.sender = :u2 AND fr.receiver = :u1)) " +
           "ORDER BY fr.createdAt DESC")
    List<FriendRequest> findAllRequestsBetweenUsers(@Param("u1") User u1, @Param("u2") User u2);

    long countByReceiverAndStatus(User receiver, RequestStatus status);
}
