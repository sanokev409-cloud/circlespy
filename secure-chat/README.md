# CircleSpy Secure Client Chat

This folder is reserved for the CircleSpy client messaging application.

The application is not yet connected to a messaging server and must not collect or transmit client messages until the encryption, authentication, and authorization milestones in the implementation specification are complete.

MVP requirements:
- Named client entry (name is not identity verification)
- Text-only conversations
- One owner-controlled administrator account
- Multiple explicitly verified administrator devices
- End-to-end encryption only after the full implementation is validated
- No attachments, public room directory, analytics, or message-body notifications

Do not deploy a placeholder chat form that appears to accept confidential messages. Until the secure service is ready, the public website should not advertise the chat as available.