# Learnify · API

REST API for [Learnify](https://learnify-frontend-mu.vercel.app), a learning platform with courses, progress tracking, certificates and an admin studio.

**Live API:** https://lernify-backend.vercel.app
**Frontend repo:** [Learnify-frontend](https://github.com/rahulprmr18/Learnify-frontend)

## Highlights

- **Auth:** email sign-up with 6-digit verification codes (resendable), JWT sessions, password reset links that expire after 15 minutes and work once, bcrypt hashing
- **Roles:** students, admins and a super admin; shared **demo accounts** for visitors, with admin writes blocked and real users' emails masked
- **Courses & lessons:** CRUD with ordering, free-preview lessons and public course pages that never expose locked videos
- **Uploads:** the API issues short-lived tokens so browsers upload straight to **Vercel Blob**, so large videos skip the serverless 4.5 MB body limit. Files are deleted from storage when their course or lesson is deleted.
- **Progress:** per-lesson completion, "resume where you left off", completion dates
- **Certificates:** public verification endpoint for shareable certificates
- **Analytics:** totals, completion rate, monthly signups and enrollments, top courses (MongoDB aggregations)
- **Payments:** Razorpay checkout and signature verification when keys are set; otherwise a clearly labelled demo checkout
- **Security:** Helmet headers, CORS allow-list, validated input, no password hashes in responses, generic answers on login and password-reset to prevent account discovery
- **Serverless-ready:** the Express app is exported for Vercel Functions and reuses one cached MongoDB connection across invocations

## Tech stack

Node.js, Express, MongoDB Atlas, Mongoose, JWT, bcrypt, Nodemailer (Gmail SMTP), Vercel Blob, Razorpay, Helmet. Deployed on Vercel.

## API overview

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/user/register` · `/verify` · `/resend-otp` | public | Sign up with email verification |
| POST | `/api/user/login` · `/demo` | public | Log in, or use a demo account |
| POST | `/api/user/forgot` · `/reset` | public | Password reset |
| GET/PUT | `/api/user/me` | user | Profile |
| PUT | `/api/user/password` | user | Change password |
| GET | `/api/course/all` · `/course/:id` | public | Catalog and course page (with curriculum) |
| GET | `/api/certificate/:id` | public | Verify a certificate |
| GET | `/api/lectures/:courseId` · `/lecture/:id` | enrolled | Lessons |
| POST | `/api/course/checkout/:id` · `/verification/:id` | user | Enroll / pay |
| GET/POST | `/api/user/progress` · GET `/api/user/learning` | enrolled | Progress and dashboard |
| POST/PUT/DELETE | `/api/course/...` · `/api/lecture/:id` | admin | Manage courses and lessons |
| POST | `/api/upload` | admin | Token for direct browser uploads |
| GET | `/api/stats` · `/api/users` | admin | Analytics and users |
| PUT | `/api/users/:id/role` | super admin | Promote or demote admins |

## Running locally

```bash
npm install
npm run dev        # http://localhost:5000
node scripts/seed.js   # optional: sample courses and demo accounts
```

Create a `.env` file (never commit it):

```
DB=mongodb+srv://...           # MongoDB connection string
Jwt_Sec=...                    # random secrets for sessions, verification and resets
Activation_Secret=...
Forgot_Secrate=...
Gmail=you@gmail.com            # Gmail address and app password for sending emails
Password=...
frontendurl=http://localhost:5173
BLOB_READ_WRITE_TOKEN=...      # Vercel Blob (uploads); `vercel env pull` provides it
Razorpay_Key=...               # optional, payments
Razorpay_Secret=...
```
