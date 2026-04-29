# Security Spec for EduLab AI Q&A Community

## 1. Data Invariants
- A question must have a valid `authorId` matching the authenticated user.
- Comments can be created by the user (student/teacher) or the system (AI).
- Users cannot modify or delete questions/comments they do not own.
- AI Assistant comments (role: 'ai') can only be created by the system (modeled as a specific UI action in this prototype, but rules will protect it).
- Likes are incremented fairly.

## 2. The Dirty Dozen Payloads (Denial Examples)
1. Creating a question with a different `authorId`.
2. Updating a question's `subject` after creation.
3. Deleting a question owned by another user.
4. Injecting a 1MB string into a question's `title`.
5. Creating a comment with a fake `createdAt` timestamp from the client.
6. Spoofing the `role` field in a user profile to 'teacher'.
7. Updating the `content` of a comment owned by someone else.
8. Listing questions without being signed in (if PII is present).
9. Modifying the `likes` count directly without validation.
10. Creating a user profile for a different UID.
11. Injecting special characters into document IDs.
12. Attempting to read private user info of another user.

## 3. Test Runner (Conceptual)
All the above payloads should be rejected by `PERMISSION_DENIED`.
