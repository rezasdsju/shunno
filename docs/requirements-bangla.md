# SHUNNO – Complete Project Requirements & Development Guidelines

## 1. Project Documentation & Development Rules

1. যেকোনো Development Task শুরু করার আগে অবশ্যই Project-এর Documentation পড়তে হবে।
2. বিশেষভাবে নিচের Files-গুলো পড়তে হবে:
   - `blueprint.md`
   - `AGENTS.md`
   - `README.md`
   - `development-progress.md`
   - `/docs` Directory-এর সব Markdown Files।
   - Project-এর অন্যান্য Documentation ও প্রয়োজনীয় Files।
3. Project-এর Architecture, Existing Code Structure, Database Models, API Endpoints এবং Validation Rules বুঝে তারপর Development শুরু করতে হবে।
4. **`blueprint.md` and `requirements-bangla.md` কখনো পরিবর্তন করা যাবে না।** এটি শুধু পড়া ও Reference হিসেবে ব্যবহার করতে হবে।
5. Project-এর Development Progress অনুযায়ী অন্যান্য Relevant Documentation files অবশ্যই আপডেট করতে হবে। প্রয়োজন হলে নতুন docs file(.md file) create ও করে ফেলবে:
   - `AGENTS.md`
   - `README.md`
   - `development-progress.md`
   - `/docs` Directory-এর সব Relevant Markdown Files (`blueprint.md` and `requirements-bangla.md` ছাড়া)।
6. সবসময় Best Practices, Modern Architecture, Maintainable Code Structure এবং Appropriate Design Patterns অনুসরণ করতে হবে।
7. কোনো অবস্থাতেই GitHub-এ Commit করা যাবে না।

## 2. Database & API Requirements

1. Project-এর সব Data বাস্তব Database থেকে API-এর মাধ্যমে আসতে হবে।
2. কোনো অবস্থাতেই Dummy Data, Mock Data বা Static Data ব্যবহার করা যাবে না।
3. Frontend-এর প্রতিটি জায়গায় যেখানে Dynamic Data প্রয়োজন, সেখানে Backend API ব্যবহার করতে হবে।
4. Existing Database-এর নাম: `shunno`।

### বর্তমানে Database-এ থাকা Collections

- `account`
- `admin_dashboards`
- `chapters`
- `classes`
- `english`
- `exam_sessions`
- `exams`
- `questions`
- `rateLimit`
- `results`
- `session`
- `student_dashboards`
- `subjects`
- `user`
- `verification`

5. Student Dashboard এবং Admin Dashboard-এর জন্য প্রয়োজনীয় API তৈরি করতে হবে।
6. বর্তমানে Dashboard-গুলোতে Dummy Data ব্যবহার করা হচ্ছে কি না, তা পরীক্ষা করে সেগুলো Backend API-এর মাধ্যমে বাস্তব Database Data দিয়ে প্রতিস্থাপন করতে হবে।
7. Student Dashboard ও Admin Dashboard-এর জন্য প্রয়োজনীয় Collections Database-এ আছে কি না যাচাই করতে হবে।
8. প্রয়োজনীয় Collections না থাকলে MongoDB-তে সেগুলো তৈরি করতে হবে।
9. সব API-তে Authentication এবং Role-Based Access Control (RBAC) নিশ্চিত করতে হবে।
10. Admin ও Student-এর Permissions আলাদা হতে হবে।
11. Existing Architecture, Database Structure এবং Validation Rules অনুসরণ করতে হবে।

## 3. Navigation & Responsive UI

1. Navbar-এর Navigation Items-এ `Practice` রাখতে হবে।
2. Hamburger Menu-এর Navigation Items-এও `Practice` রাখতে হবে।
3. Navbar এবং Hamburger Menu-তে `SHUNNO AI`-এর Navigation Item রাখতে হবে।
4. Responsive Layout নিশ্চিত করতে হবে:
   - `md` এবং তার বেশি Screen Size-এ দুই Column Layout।
   - `md`-এর চেয়ে ছোট Screen Size-এ এক Column Layout।
5. UI/UX হতে হবে Modern, Clean, User-Friendly এবং Fully Responsive।
6. Dark Mode ও Light Mode উভয় ক্ষেত্রেই UI সুন্দর ও Consistent হতে হবে।

## 4. Practice (অনুশীলন) Route

Practice Route-এ User Subject, Chapter অথবা Topic নির্বাচন করে অনুশীলন করতে পারবে।

### Requirements

1. User Subject, Chapter অথবা Topic নির্বাচন করলে সংশ্লিষ্ট Questions Database থেকে Randomly Fetch করতে হবে।
2. এক পেজে সর্বোচ্চ ১০টি Question দেখাতে হবে।
3. সব Questions একই পেজে থাকবে। প্রতিটি Question-এর জন্য আলাদা Page বা Next/Next Navigation থাকবে না।
4. প্রতিটি Question-এর Answer আলাদাভাবে Submit করার ব্যবস্থা থাকতে হবে।
5. Answer Submit করার সঙ্গে সঙ্গে:
   - সঠিক Answer দেখাতে হবে।
   - বিস্তারিত Solution বা Explanation দেখাতে হবে।
6. ১০টির বেশি Question থাকলে `Load More` অথবা Pagination-এর মাধ্যমে পরবর্তী Questions দেখাতে হবে।
7. `md` এবং তার বেশি Screen Size-এ Questions দুই Column-এ দেখাতে হবে।
8. `md`-এর চেয়ে ছোট Screen Size-এ Questions এক Column-এ দেখাতে হবে।
9. সব Questions এবং Solutions Database থেকে API-এর মাধ্যমে আসতে হবে।

## 5. Government Job Preparation – English Question Database

SHUNNO-এর **Government Job Preparation → English** বিভাগের বিভিন্ন Topic/Chapter-এর জন্য API-এর মাধ্যমে Question Database-এ পর্যাপ্ত মানসম্মত MCQ Questions যুক্ত করতে হবে।

### 5.1 প্রথমে যা যাচাই করতে হবে

1. Existing Academic Structure পরীক্ষা করতে হবে।
2. Existing Question Model পরীক্ষা করতে হবে।
3. Existing API Endpoints পরীক্ষা করতে হবে।
4. প্রয়োজন অনুযায়ী Subject, Chapter ও Topic তৈরি করতে হবে।
5. Existing API ব্যবহার করে বাস্তব Database-এ Questions Insert করতে হবে।

### 5.2 Topics

নিচের সব Topics অন্তর্ভুক্ত করতে হবে:

1. Appropriate Preposition
2. Idioms and Phrases
3. Group Verbs / Phrasal Verbs
4. Synonyms and Antonyms
5. One Word Substitution
6. Spelling
7. Parts of Speech
8. Tense
9. Voice Change
10. Narration
11. Subject-Verb Agreement
12. Right Form of Verbs
13. Sentence Correction
14. Analogy
15. Proverbs

### 5.3 Question Requirements

প্রতিটি Question-এর ক্ষেত্রে:

- ৪টি MCQ Options থাকতে হবে।
- সঠিক Answer নির্ধারণ করতে হবে।
- বিস্তারিত Explanation দিতে হবে।
- Government Job Exam উপযোগী Difficulty Level রাখতে হবে।
- BCS, Bank, Primary, NTRCA এবং অন্যান্য চাকরির পরীক্ষার উপযোগী হতে হবে।
- প্রয়োজন অনুযায়ী বাংলা ও English Explanation ব্যবহার করতে হবে।
- Duplicate Question যুক্ত করা যাবে না।
- ভুল বা অসংগতিপূর্ণ Question যুক্ত করা যাবে না।
- প্রতিটি Question সঠিক Subject ও Topic-এর সঙ্গে সম্পর্কিত হতে হবে।

### 5.4 Database Verification

1. Existing API ব্যবহার করে বাস্তব Database-এ Questions Insert করতে হবে।
2. API Response যাচাই করতে হবে।
3. Database-এ Questions সঠিকভাবে সংরক্ষিত হয়েছে কি না যাচাই করতে হবে।
4. Subject ও Chapter/Topic-এর সঙ্গে Questions-এর Relationship যাচাই করতে হবে।

## 6. Admin Dashboard

### 6.1 Dashboard Data

1. Admin Dashboard-এর জন্য প্রয়োজনীয় Backend APIs তৈরি করতে হবে।
2. Dashboard-এর সব Dummy Data সরিয়ে Database থেকে API-এর মাধ্যমে বাস্তব Data দেখাতে হবে।
3. প্রয়োজনীয় MongoDB Collections না থাকলে তৈরি করতে হবে।

### 6.2 Question Management (CRUD)

Admin Dashboard থেকে Questions-এর সম্পূর্ণ CRUD Management করতে হবে।

- Create Question
- View Questions
- Update Question
- Delete Question

### 6.3 Question Creation – Subject Selection

1. Question তৈরি করার সময় Subject Dropdown থেকে Subject নির্বাচন করা যাবে।
2. Dropdown-এ প্রয়োজনীয় Subject না থাকলে Admin Custom Subject Name লিখতে পারবে।
3. নতুন Subject তৈরি হলে সেটি `subjects` Collection-এ Save করতে হবে।
4. নতুন Subject সংশ্লিষ্ট Question-এর সঙ্গে যুক্ত হবে।
5. পরবর্তী সময়ে নতুন Subject Dropdown-এ পাওয়া যাবে।

### 6.4 Question Creation – Chapter Selection

1. Question তৈরি করার সময় Chapter Dropdown থেকে Chapter নির্বাচন করা যাবে।
2. Dropdown-এ প্রয়োজনীয় Chapter না থাকলে Admin Custom Chapter Name লিখতে পারবে।
3. নতুন Chapter তৈরি হলে সেটি `chapters` Collection-এ Save করতে হবে।
4. নতুন Chapter সংশ্লিষ্ট Subject-এর সঙ্গে সম্পর্কিত হতে হবে।
5. পরবর্তী সময়ে নতুন Chapter Dropdown-এ পাওয়া যাবে।
6. **Chapter একটি Optional Field।**
7. Chapter নির্বাচন না করেও Question তৈরি করা যাবে।
8. Chapter Name না দিলেও Question Create করা যাবে।
9. কোনো Chapter নির্বাচন না করলে Question-এর সঙ্গে কোনো Chapter যুক্ত থাকবে না (`null` বা উপযুক্ত Optional Relationship)।

## 7. Student Dashboard

### 7.1 Dashboard Data

1. Student Dashboard-এর জন্য প্রয়োজনীয় Backend APIs তৈরি করতে হবে।
2. Dashboard-এর সব Dummy Data সরিয়ে Database থেকে API-এর মাধ্যমে বাস্তব Data দেখাতে হবে।
3. প্রয়োজনীয় MongoDB Collections না থাকলে তৈরি করতে হবে।

### 7.2 Exam Statistics

Logged-in Student-এর জন্য Dashboard-এ Exam Statistics Implement করতে হবে।

প্রয়োজনীয় Statistics এবং Ranking Database-এর বাস্তব Data থেকে API-এর মাধ্যমে আনতে হবে।

### 7.3 Student Ranking

1. Student-এর Exam Performance অনুযায়ী Ranking দেখাতে হবে।
2. Ranking বাস্তব Exam Results ও Database Data-এর ভিত্তিতে নির্ধারিত হতে হবে।

### 7.4 Home Navigation

Student Dashboard-এ Home Page-এ ফিরে যাওয়ার জন্য একটি Option থাকতে হবে।

## 8. Question Bank Route

Question Bank Route-এ User Subject ও Chapter অনুযায়ী Questions দেখতে পারবে।

### Requirements

1. User Subject নির্বাচন করে সেই Subject-এর Question Bank দেখতে পারবে।
2. User Subject এবং Chapter নির্বাচন করে সেই নির্দিষ্ট Chapter-এর Question Bank দেখতে পারবে।
3. Subject অনুযায়ী Questions Database থেকে API-এর মাধ্যমে Fetch করতে হবে।
4. Chapter অনুযায়ী Questions Database থেকে API-এর মাধ্যমে Fetch করতে হবে।
5. কোনো Dummy বা Mock Data ব্যবহার করা যাবে না।

## 9. Examinations Route

Examinations Route-এ User নিজের পছন্দ অনুযায়ী Exam তৈরি করতে পারবে।

### Requirements

1. User Subject নির্বাচন করে সেই Subject-এর ওপর Exam তৈরি করতে পারবে।
2. User Subject এবং Chapter নির্বাচন করে নির্দিষ্ট Chapter-এর ওপর Exam তৈরি করতে পারবে।
3. Selected Subject/Chapter অনুযায়ী Questions Database থেকে API-এর মাধ্যমে Fetch করতে হবে।
4. Exam-এর Questions বাস্তব Database-এর Questions থেকে তৈরি করতে হবে।
5. কোনো Static বা Dummy Question ব্যবহার করা যাবে না।

## 10. SHUNNO AI – AI Assistant

Project-এ একটি AI Assistant Implement করতে হবে।

**AI Assistant-এর নাম: `SHUNNO AI`**

### 10.1 AI Assistant-এর অবস্থান

SHUNNO AI নিচের জায়গাগুলোতে Available থাকতে হবে:

1. Navbar-এর Navigation Items।
2. Hamburger Menu-এর Navigation Items।
3. Home Page।
4. Footer।

### 10.2 AI Configuration

Environment Variables:

```env
GEMINI_API_KEY=
GEMINI_AI_MODEL=gemini-3.5-flash-lite
GEMINI_AI_FALLBACK_MODEL=gemini-3.6-flash
```

AI Assistant-এর জন্য উপরের Configuration ব্যবহার করতে হবে।

## 11. User Profile Management

Admin এবং Student উভয়ের জন্য Profile Management Implement করতে হবে।

### 11.1 Profile View

1. Logged-in Admin ও Student `Profile`-এ Click করে নিজের Profile দেখতে পারবে।
2. Admin ও Student-এর Profile Information আলাদাভাবে সঠিকভাবে প্রদর্শন করতে হবে।

### 11.2 Profile Edit

1. Admin নিজের Profile Edit করতে পারবে।
2. Student নিজের Profile Edit করতে পারবে।
3. Profile Information Update করার ব্যবস্থা থাকতে হবে।

### 11.3 Profile Image Upload

Profile Image Upload করার দুটি ব্যবস্থা থাকতে হবে:

- Image Link দিয়ে Upload করা।
- Local Folder থেকে Image Select করে Upload করা।

Environment Variable:

```env
IMGBB_API_KEY=
```

Profile Image Upload-এর জন্য ImgBB API ব্যবহার করতে হবে।

### 11.4 Class Selection

1. User Profile Edit করার সময় Class Select করতে পারবে।
2. Class একটি Optional Field।
3. Class Information Database-এ সংরক্ষণ করতে হবে।

## 12. Personalized Exam Suggestions

User Profile-এ নির্বাচিত Class-এর ভিত্তিতে Home Page-এ Exam Suggestions দেখাতে হবে।

### Requirements

1. Home Page-এ Hero Section-এর পরে Personalized Exam Suggestions দেখাতে হবে।
2. User Profile-এ Class Select করা থাকলে সেই Class অনুযায়ী Relevant Exam Suggestions দেখাতে হবে।
3. Suggestions Database থেকে আসতে হবে।
4. কোনো Static বা Hardcoded Suggestion ব্যবহার করা যাবে না।
5. উদাহরণ:
   - Government Job Preparation-এর জন্য Appropriate Preposition।
   - Idioms and Phrases।
   - অন্যান্য Relevant Topics।
6. কোন Class বা Category-এর জন্য কোন Exam Suggestion দেখানো হবে, সেই Information Database থেকে নির্ধারিত হতে হবে।

## 13. Hero Section – Authentication-Based Button

Home Page-এর Hero Section-এ Logged-in User অনুযায়ী Button পরিবর্তন করতে হবে।

- **Logged-in Student:** `Create Account` Button-এর পরিবর্তে Student Dashboard-এ যাওয়ার Button দেখাতে হবে।
- **Logged-in Admin:** `Create Account` Button-এর পরিবর্তে Admin Dashboard-এ যাওয়ার Button দেখাতে হবে।
- **Logged-out User:** আগের `Create Account` Button থাকবে।

## 14. Internationalization (Bengali & English)

Project-এ Bengali ও English Translation Implement করতে হবে।

1. `next-intl` ব্যবহার করতে হবে।
2. Best Practices অনুসরণ করে Localization Structure তৈরি করতে হবে।
3. প্রয়োজনীয় সব UI Text Bengali ও English-এ Available থাকতে হবে।
4. Language Switching-এর ব্যবস্থা থাকতে হবে।
5. Existing Architecture-এর সঙ্গে সামঞ্জস্য রেখে Translation Implement করতে হবে।

## 15. Toast Notifications

Project-এর সব Relevant জায়গায় Modern Toast Notification Implement করতে হবে।

- Success Notifications
- Error Notifications
- Validation Notifications
- Loading/Progress Feedback যেখানে প্রয়োজন

`Sonner` অথবা অন্য কোনো উপযুক্ত Modern Toast Library ব্যবহার করা যাবে।

## 16. Security & Access Control

1. সব Protected API-তে Authentication নিশ্চিত করতে হবে।
2. Role-Based Access Control (RBAC) Implement করতে হবে।
3. Admin-only API শুধু Admin Access করতে পারবে।
4. Student-only API শুধু Student Access করতে পারবে।
5. User নিজের Profile-ই View ও Update করতে পারবে।
6. Unauthorized Access প্রতিরোধ করতে হবে।
7. Existing Authentication ও Authorization Architecture অনুসরণ করতে হবে।

## 17. UI/UX & Theme Requirements

1. Modern এবং Professional UI/UX নিশ্চিত করতে হবে।
2. Fully Responsive Design হতে হবে।
3. Dark Mode এবং Light Mode উভয় Theme Support করতে হবে।
4. প্রতিটি Theme-এ সব Components, Pages, Forms, Tables, Dialogs এবং অন্যান্য UI Elements সঠিকভাবে কাজ করতে হবে।
5. Consistent Design System অনুসরণ করতে হবে।
6. প্রয়োজনীয় জায়গায় Loading State, Empty State, Error State এবং Toast Notification থাকতে হবে।

## 18. Final Non-Negotiable Requirements

নিচের বিষয়গুলো পুরো Development Process-এ অবশ্যই মেনে চলতে হবে।

1. **No Dummy Data:** কোনো Mock, Dummy বা Hardcoded Dynamic Data ব্যবহার করা যাবে না।
2. **Database-Driven:** সব Dynamic Data বাস্তব MongoDB Database থেকে API-এর মাধ্যমে আসতে হবে।
3. **Protected APIs:** API-গুলো Authentication এবং Role-Based Access Control দ্বারা Protected হতে হবে।
4. **Documentation First:** Development-এর আগে Project Documentation ও প্রয়োজনীয় Project Files পড়তে হবে।
5. **Never Modify Blueprint:** `blueprint.md` কখনো পরিবর্তন করা যাবে না।
6. **Documentation Updates:** Development Progress অনুযায়ী অন্যান্য Relevant Documentation এবং `/docs`-এর Markdown Files আপডেট করতে হবে।
7. **Best Practices:** Architecture, Code Structure, Validation, Security এবং Maintainability-এর Best Practices অনুসরণ করতে হবে।
8. **Responsive UI:** Mobile, Tablet ও Desktop-এ সঠিকভাবে কাজ করতে হবে।
9. **Dark & Light Mode:** উভয় Theme-এ Consistent UI নিশ্চিত করতে হবে।
10. **Never Commit:** কোনো অবস্থাতেই GitHub-এ Commit করা যাবে না।




## 19. Notifications – Implementation Status Verification

Student Dashboard এবং Admin Dashboard উভয় জায়গায় Real Notification System Implement করা হয়েছে কি না, তা পরীক্ষা করো।

বিশেষভাবে যাচাই করতে হবে:

1. Notification কি বাস্তব MongoDB Database-এ সংরক্ষিত হচ্ছে?
2. Notification কি Backend API-এর মাধ্যমে Frontend-এ Fetch করা হচ্ছে?
3. Admin এবং Student-এর জন্য আলাদা ও সঠিক Notification তৈরি হচ্ছে কি না?
4. প্রতিটি User কি শুধু তার নিজের জন্য নির্ধারিত Notifications দেখতে পাচ্ছে?
5. Notification Bell-এ সঠিক Unread Count দেখাচ্ছে কি না?
6. Notification Read, Mark as Read, Mark All as Read এবং Delete কার্যকরভাবে কাজ করছে কি না?
7. Notification-এ Click করলে সংশ্লিষ্ট Page-এ Navigate করছে কি না?
8. Page Refresh করলেও Database থেকে আগের Notifications পুনরায় Load হচ্ছে কি না?
9. নতুন কোনো Relevant Event ঘটলে স্বয়ংক্রিয়ভাবে Notification তৈরি হচ্ছে কি না?
10. Notification সম্পর্কিত সব API কি Authentication এবং Role-Based Access Control (RBAC) দ্বারা Protected?

প্রথমে Existing Frontend, Backend, API Endpoints, Database Collections এবং সংশ্লিষ্ট Code পরীক্ষা করে বাস্তব Implementation Status নির্ধারণ করো।

যদি Notification System সম্পূর্ণ Implement করা না থাকে, তাহলে প্রয়োজনীয় Backend API, MongoDB Collection, Notification Creation Logic এবং Frontend Integration Implement করে সম্পূর্ণ কার্যকর করো।

**গুরুত্বপূর্ণ:** কোনো Dummy বা Mock Notification ব্যবহার করা যাবে না। সব Notification বাস্তব Event-এর ভিত্তিতে তৈরি হয়ে Database-এ সংরক্ষিত হবে এবং API-এর মাধ্যমে Dashboard-এ প্রদর্শিত হবে।

Implementation শেষে Admin ও Student উভয়ের Notification System Testing এবং Database Verification করো।






## 20. Dashboard Search

Verify that the existing Admin Dashboard Search works properly and fix any issues found. Implement Search Functionality in the Student Dashboard also, ensuring it works correctly.


## 21. Button Style

project এর প্রতিটি button/Click places এর ক্ষেত্রে cursor pointer থাকতে হবে এবং প্রতি button এ dynamic animation থাকতে হবে।


## 22. Search & Filtering Strategy:

প্রজেক্টের অনেক জায়গায় ইতোমধ্যে Search ও Filter functionality implement করা হয়েছে। বর্তমানে থাকা এবং ভবিষ্যতে যোগ হওয়া সব Search ও Filter functionality-এর ক্ষেত্রে AI Agent নিজেই প্রয়োজন অনুযায়ী সবচেয়ে উপযুক্ত পদ্ধতি (Client-side অথবা Server-side) নির্বাচন করবে। প্রয়োজনে আগের implementation পরিবর্তন করতে পারবে, তবে উপযুক্ত থাকলে অপ্রয়োজনীয় পরিবর্তন করবে না। Server-side Search ও Filtering-এর ক্ষেত্রে URL Query Parameters-এর সঙ্গে search ও filter state synchronize করতে হবে, যাতে Browser Address Bar-এ URL স্বয়ংক্রিয়ভাবে update হয়। AI Agent সবসময় Project Context অনুযায়ী Modern and best Engineering Practice অনুসরণ করবে এবং প্রয়োজন বুঝে নিজস্ব বিচার-বিশ্লেষণের মাধ্যমে Implementation-এর সিদ্ধান্ত নেবে।



## 23. Notes & Study Materials Management

- Admin Dashboard-এ Notes Management system implement করতে হবে, যেখানে Admin PDF notes upload, view, update এবং delete করতে পারবে।
- Notes সম্পর্কিত সব API Express Backend-এ implement করতে হবে।
- Actual PDF files Supabase Storage-এ এবং file metadata MongoDB-তে সংরক্ষণ করতে হবে।
- Supabase integration-এর জন্য Backend `.env`-এ থাকা নিচের environment variables ব্যবহার করতে হবে:
  - `SUPABASE_URL`
  - `SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_SECRET_KEY`
  - `SUPABASE_BUCKET_NAME`
- শুধুমাত্র Admin notes upload, update এবং delete করতে পারবে।
- Main Navbar এবং Hamburger Menu-তে **Notes** নামে একটি navigation item রাখতে হবে। এতে click করলে user Notes page-এ যেতে পারবে।
- Logged-in users Notes routes-এ গিয়ে available notes দেখতে, PDF preview করতে এবং download করতে পারবে।
- Authentication, Authorization, file validation, error handling এবং secure file access নিশ্চিত করতে হবে।
- বিদ্যমান project architecture ও coding conventions অনুসরণ করতে হবে। Project context অনুযায়ী AI Agent নিজেই Best Practice অনুসরণ করে প্রয়োজনীয় implementation decision নেবে।



## 24. Voice-to-Text Support for Admin Question Creation Form

Implement optional Voice-to-Text functionality in all text input fields of the Admin Question Creation Form, including Question, all four Options (A, B, C, D), and Explanation. Use the browser's native Web Speech API (SpeechRecognition) with TypeScript and React Hooks. Support Bangla (bn-BD) and English (en-US), with a language switch option. Each field must have its own Microphone button so Admins can independently dictate content into any field. Preserve existing text when adding recognized speech, allow manual editing at any time, and provide Start/Stop controls with proper microphone permission and browser compatibility handling. Keep manual typing fully functional and make Voice Input optional. Do not use next-intl or external Speech-to-Text APIs for this feature.


## 25. SHUNNO — Mobile App Development Guidelines

১. SHUNNO project-এ `mobile-app/` নামে একটি সম্পূর্ণ Mobile App তৈরি করো; project structure হবে `api/` (Backend), `web/` (Web Frontend) এবং `mobile-app/` (Mobile App)।

২. Mobile App development শুরু করার আগে সম্পূর্ণ `web/` folder ভালোভাবে analyze করো এবং existing UI, features, design system, API integration, authentication ও business logic সম্পর্কে পরিষ্কার ধারণা নাও।

৩. `web/` এবং `api/`-তে যেসব features ইতিমধ্যে implemented আছে, সেগুলোর সঙ্গে সামঞ্জস্য রেখে Mobile App develop করো; অপ্রয়োজনীয়ভাবে কোনো existing functionality পরিবর্তন করবে না।

৪. Backend ও Web Frontend development চলাকালীন নতুন কোনো feature বা functionality যুক্ত হলে নিজে থেকেই তা identify করে Mobile App-এও প্রয়োজন অনুযায়ী implement করবে।

৫. Mobile App-এর জন্য modern tools, technologies, clean architecture, reusable components এবং maintainable coding practices, best and modern approach of mobile app development অনুসরণ করো।

৬. App-এর UI হবে modern, premium-looking, user-friendly এবং সব ধরনের mobile screen size-এর জন্য fully responsive; Android ও iOS compatibility নিশ্চিত করো।

৭. প্রয়োজন অনুযায়ী smooth animations, dynamic animations, interactive 3D effects এবং visually impressive 3D animations implement করো, তবে অপ্রয়োজনীয় animation দিয়ে App ভারী করবে না।

৮. App-এর loading speed, rendering performance, memory usage, network requests এবং overall user experience সর্বোচ্চ গুরুত্ব দিয়ে optimize করো।

৯. Existing Backend API, authentication, database structure, localization (Bangla/English), Light/Dark Theme এবং user roles-এর সঙ্গে consistent integration নিশ্চিত করো। Default Theme is dark.

১০. প্রতিটি implementation-এর পর relevant documentation update করো, testing ও error handling নিশ্চিত করো এবং `web/` ও `api/`-এর সঙ্গে Mobile App-এর functionality ও behavior যতটা সম্ভব synchronized রাখো।

১১. `mobile-app/` তৈরির জন্য React Native + Expo + TypeScript ব্যবহার করো এবং Android ও iOS উভয়ের জন্য Native Mobile App development নিশ্চিত করো।

১২. `web/`-এ Next.js-এর মাধ্যমে PWA (Progressive Web App) support যুক্ত করো, যাতে ব্যবহারকারীরা Browser থেকে SHUNNO install করে App-এর মতো ব্যবহার করতে পারে; PWA এবং Native Mobile App যেন আলাদা implementation হয়।

১৩. Mobile App ও PWA একই Backend API ব্যবহার করবে; authentication, user session, API integration এবং data synchronization নিরাপদ ও consistent রাখতে হবে।

১৪. Android-এর জন্য APK ও production-ready Android App Bundle (AAB) build করার ব্যবস্থা রাখো এবং Google Play Store publishing-এর জন্য app signing, package name, app icon, splash screen ও release configuration প্রস্তুত করো।

১৫. Google Play Store-এর latest publishing policies, target SDK, privacy requirements, Data Safety, permissions এবং Closed Testing requirements অনুসরণ করো; পাশাপাশি GitHub Releases বা Website-এর মাধ্যমে APK distribution-এর সুবিধা রাখো।

১৬. `api/` ও `web/`-তে নতুন feature যুক্ত হলে Mobile App এবং PWA-তে তার প্রয়োজনীয় implementation স্বয়ংক্রিয়ভাবে সমন্বয় করো; তবে কোনো পরিবর্তন না বুঝে বা পরীক্ষা না করে existing working functionality পরিবর্তন করবে না।

১৭. Project-এর `AGENTS.md`, `README.md`, `blueprint.md` এবং অন্যান্য relevant documentation ভালোভাবে অনুসরণ করো; `blueprint.md` অবশ্যই read-only থাকবে, কখনো modify করবে না। Mobile App, PWA এবং Backend-এর architecture ও development progress অনুযায়ী documentation নিয়মিত update করো।




## 26. Personalized Exam Recommendation

1. ইউজার Profile থেকে যে Class সেট করবে, Home Page-এ সেই Class-এর উপযোগী Exam Suggestion আগের মতোই দেখাতে হবে।

2. ইউজার যখন কোনো Exam Page থেকে নির্দিষ্ট Subject, Chapter বা Topic অনুযায়ী Exam দেবে, তখন তার Exam Activity ও পছন্দের বিষয়গুলো Track করে Home Page-এ সেই অনুযায়ী Relevant Exam Suggestion দেখাতে হবে।

3. Recommendation System-এ Profile-based এবং Activity-based Suggestions আলাদাভাবে অথবা Combined ভাবে দেখানোর ব্যবস্থা রাখতে হবে। যেমন:
   - **Recommended for Your Class**
   - **Based on Your Practice History**
   - **Recommended for You**

4. ইউজারের Exam History ও Practice Activity অনুযায়ী Recommendation নিয়মিত Update হবে।

5. সম্পূর্ণ Recommendation System বিদ্যমান Backend, Database এবং API-এর মাধ্যমে Implement করতে হবে। কোনো Static বা Mock Data ব্যবহার করা যাবে না। প্রয়োজন অনুযায়ী বিদ্যমান Architecture অনুসরণ করে Backend, Database ও API Update বা Extend করতে হবে।


----------------------------------------------------------------

উপরে উল্লেখিত SHUNNO Project-এর সব Requirements পর্যালোচনা করে প্রতিটি Requirement কতটুকু সম্পন্ন হয়েছে, তা Percentage (%) সহ একটি Table-এ দেখাও।

এরপর:

1. যেসব Requirements সম্পূর্ণভাবে Implement করা হয়েছে, সেগুলো Completed হিসেবে চিহ্নিত করো।
2. যেসব Requirements আংশিকভাবে Implement করা হয়েছে, সেগুলোর অবশিষ্ট কাজ সম্পন্ন করে ১০০% Complete করো।
3. যেসব Requirements এখনো Implement করা হয়নি, সেগুলো Implement করো।
4. প্রতিটি Implementation-এর পর প্রয়োজনীয় Testing ও Verification করো।
5. সবশেষে Updated Completion Percentage সহ একটি Final Progress Table দেখাও।

**গুরুত্বপূর্ণ:** কোনো Requirement আংশিক বা সম্পূর্ণ Implement করা হয়েছে বলে অনুমান করা যাবে না। প্রথমে Existing Codebase, Frontend, Backend, APIs, Database এবং Project Documentation পরীক্ষা করে বাস্তব Implementation Status নির্ধারণ করতে হবে।

সব Requirements পূরণ না হওয়া পর্যন্ত Development চালিয়ে যেতে হবে। কোনো Requirement অসম্পূর্ণ রেখে সেটিকে Completed হিসেবে দেখানো যাবে না।