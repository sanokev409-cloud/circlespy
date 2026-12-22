# CircleSpy Insights image gallery

This change adds a 20-image gallery to `insights.html`, with captions based on the supplied CircleSpy images and presentation slides. The image files are optimized WebP derivatives of the supplied PNG/JPEG screenshots.

## Supabase configuration

- Project: `zdcwhsjdllqwpxipgkbx`
- Public bucket: `insights`
- Object folder: `gallery/`
- Access: public reads for use on the website
- Upload policy: anonymous INSERT only for the 20 approved object names; no UPDATE or DELETE permission was added.

## One-time image transfer

The ChatGPT-produced ZIP bundle contains all 20 optimized WebP files. Extract it, open `insights-upload.html` in a browser, select all 20 files and upload them. The helper calls the Supabase Storage REST API with the project's publishable key. After upload, refresh `insights.html`.

The upload helper is intentionally not linked from the site's main navigation. Remove `insights-upload.html` after the upload has been completed.

## Content note

The captions describe themes and wording in the supplied presentation/social-post screenshots. They do not independently verify any credentials, services, investigations, client results, or case histories. Existing case studies on the page remain marked illustrative.
