package com.trustsense.repositories;

import com.trustsense.models.Session;
import com.trustsense.models.SessionState;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface SessionRepository extends MongoRepository<Session, String> {
    Optional<Session> findByIdAndState(String id, SessionState state);
    List<Session> findByUserIdAndState(String userId, SessionState state);
}
