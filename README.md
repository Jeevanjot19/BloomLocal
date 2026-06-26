# BloomLocal - Technical Documentation

This document provides a comprehensive overview of the BloomLocal web application, covering its architecture, features, technology stack, and operational details.

---

## 1. Core Features (User-Facing)

- **Authentication:**
  - **Signup (`/register`):** New users can create an account by providing their name, email, password, and selecting an initial role (Customer, Vendor, Rider, or Admin).
  - **Login (`/login`):** Registered users can sign in using their email and password.
  - **Social Logins:** Not currently implemented but can be added via Firebase Authentication.

- **Account Management (`/my-account`):**
  - View profile information (name, email, current roles).
  - Add new roles (e.g., a customer can become a vendor or rider).

- **Shopping & Discovery:**
  - **Shop Listing (`/shops`):** A public page that displays all `active` vendor shops.
  - **Search & Filtering:** Users can search for shops or products by name, keywords, or pincode. They can also sort nearby shops using their browser's geolocation.
  - **Shop Detail Page (`/shops/[id]`):** Each shop has a dedicated page displaying its banner, details, ratings, and a browsable inventory categorized into tabs (Fresh Flowers, Pre-made Bouquets, etc.).

- **Ordering & Cart:**
  - **Product Interaction:** Users can view detailed product information and add items to their cart.
  - **Cart Management:** A slide-out cart sheet allows users to view, modify quantities, or remove items. The cart is persistent using `localStorage` and restricted to one shop at a time.
  - **Custom Bouquet Builder (`/shops/[id]`):** A dedicated interface for users to create their own bouquets by selecting individual flowers, wrappers, and accessories.
  - **Cash on Delivery (COD):** The current implementation uses a "Pay on Delivery" model. Users can place orders without upfront online payment.

- **Order Management (`/my-orders`):**
  - **Order History:** Customers can view a list of their past and current orders.
  - **Order Status Tracking:** Each order displays its current status (e.g., Pending, Preparing, Out for Delivery, Delivered).
  - **Review Submission:** After an order is marked as "Delivered," customers can submit a rating and a written review for the shop.

- **AI-Powered Features:**
  - **AI Bouquet Assistant (`/ai-assistant`):** Users can input an occasion and preferences to receive AI-generated bouquet suggestions and design rationale, powered by Genkit and Google's Gemini models.

---

## 2. Admin, Vendor, & Rider Features

### Admin Dashboard (`/dashboard/admin`)
- **Central Dashboard:** An overview of platform-wide statistics, including total revenue, total orders, and user counts by role (Customers, Vendors, Riders). Includes a 7-day sales chart.
- **User Management:** View all registered users and manage their roles. Admins can add or remove roles, with logic preventing conflicts (e.g., an admin cannot also be a vendor).
- **Shop Management:** View all shops on the platform. Admins can approve (`active`), temporarily disable (`disabled`), or set shops to (`pending`) status.
- **Order Management:** View a comprehensive list of every order placed on the platform for tracking and support purposes.
- **Review Moderation:** View all customer reviews and delete inappropriate ones. Deleting a review correctly recalculates the shop's average rating.

### Vendor Dashboard (`/dashboard/vendor`)
- **Shop Profile Management:** Vendors can create and edit their shop profile, including name, description, address, and image. New shops are `pending` by default until admin approval.
- **Product & Inventory Management:** Vendors can add, edit, and delete products from their inventory. This includes setting names, prices, categories, descriptions, keywords, and images.
- **Order Management:** Vendors can view and manage incoming orders for their shop. They can accept, reject, mark as preparing, and mark as ready for pickup.
- **Sales Analytics:** A dashboard provides an overview of new orders, total revenue, and a 7-day sales chart for their specific shop.

### Rider Dashboard (`/dashboard/rider`)
- **Available Deliveries:** Riders see a list of orders that are `ready` for pickup and have not yet been assigned to a rider.
- **Delivery Management:** Riders can accept available deliveries. Accepted jobs move to their "My Deliveries" list, where they can mark them as `delivered` upon completion.

---

## 3. UI/UX Design Details

- **Design Style:** Modern, clean, and professional, utilizing a generous amount of whitespace, rounded corners (`rounded-lg`), and subtle shadows (`shadow-lg`). The aesthetic is guided by the **ShadCN UI** component library.
- **Layout:** The layout is responsive, using Tailwind CSS's mobile-first utility classes. Key components like sidebars and grids adapt to different screen sizes.
- **Responsiveness:** The app is designed to work seamlessly on desktop, tablet, and mobile devices. Mobile navigation is handled by a slide-out sheet menu.
- **Accessibility:** Standard accessibility practices are followed through the use of semantic HTML and ARIA attributes provided by Radix UI (the library underpinning ShadCN).
- **Typography:** The application uses 'Poppins' for headlines and 'Lora' for body text, imported via Google Fonts, to create a professional and elegant feel.

---

## 4. Technology Stack

- **Frontend Framework:** **Next.js 15** with the App Router and React 18 (Server Components).
- **UI Components:** **ShadCN UI** built on top of Radix UI and styled with **Tailwind CSS**.
- **Styling:** Tailwind CSS with a theme defined in `src/app/globals.css` using HSL CSS variables for easy customization.
- **Icons:** `lucide-react` for all icons.
- **Backend-as-a-Service (BaaS):** **Firebase**
  - **Database:** **Cloud Firestore** (NoSQL) for storing all user, shop, order, and review data.
  - **Authentication:** **Firebase Authentication** for email/password user management.
- **Generative AI:** **Genkit** (via `@genkit-ai/googleai`) using **Google Gemini** models for the AI Assistant.
- **Image Hosting:** **Cloudinary** for user-uploaded images (shop and product photos), accessed via a custom API route (`/api/upload`).
- **Form Management:** `react-hook-form` with `zod` for schema validation.
- **Deployment:** The application is configured for deployment on **Firebase App Hosting**.

---

## 5. System Architecture

The application follows a **monolithic architecture** with a clear client-server separation, leveraging Next.js's capabilities.

- **Frontend (Client):** Built with Next.js and React. Client components (`"use client"`) handle user interactions, state management (e.g., `useState`, `useCart`), and direct interaction with Firebase services (Firestore and Auth) via the Firebase client-side SDK.
- **Backend (Server-Side Logic):**
  - **Next.js Server Actions & API Routes:** Used for specific backend tasks. For instance, `/api/upload` handles image uploads to Cloudinary. Server Actions (`'use server'`) in files like `src/services/*.ts` contain the core business logic for interacting with Firestore.
  - **Genkit Flows:** AI logic is encapsulated in Genkit flows (`src/ai/flows/*.ts`), which are executed on the server.
- **Firebase (BaaS):** Acts as the primary backend, providing the database, authentication, and security rules engine. The frontend communicates directly with Firebase services, and security is enforced by Firestore Security Rules.
- **Cloudinary:** Serves as a dedicated, third-party microservice for media storage and delivery.

 
*(Note: A diagram would be placed here if available. The description serves as its replacement.)*

---

## 6. Data Flow

1.  **Read Operations:** A client component (e.g., `ShopsPage`) calls a Server Action (e.g., `getShops()`). The Server Action queries Firestore, retrieves the data, serializes it, and returns it to the client as a JSON object. The client then renders the UI with this data.
2.  **Write Operations:** A user action (e.g., submitting a form to create an order) triggers a function in a client component. This function calls a Server Action (e.g., `createOrder()`) with the new data. The Server Action validates the data and writes it directly to Firestore.
3.  **Authentication:** The client uses the Firebase Auth SDK to send credentials to Firebase. On successful authentication, Firebase returns a JWT. The SDK manages this token and subsequent requests to Firebase services are automatically authenticated. An `onAuthStateChanged` listener updates the app's UI and fetches the user's profile from Firestore.

---

## 7. Authentication & Authorization

- **Login Method:** Email and Password.
- **Session Management:** Handled by the Firebase client-side SDK, which manages user sessions and token refresh automatically.
- **Password Handling:** Passwords are not handled by our application server; they are sent directly to Firebase Authentication, which securely hashes and stores them.
- **Role-Based Access Control (RBAC):**
  - A `roles` array is stored on each user's profile document in Firestore (e.g., `['customer', 'vendor']`).
  - A central `useAuth()` hook provides the current user's roles to the application.
  - Layouts in Next.js (e.g., `/dashboard/admin/layout.tsx`) protect routes by checking if the user's `roles` array includes the required role.

---

## 8. Payment & Transactions

- **Payment Processor:** The original Stripe integration has been removed. The current system is built for **Cash on Delivery (COD)**.
- **Transaction Process:**
  1. User places an order.
  2. An `Order` document is created in Firestore with `status: 'pending'` and `paymentIntentId: 'cod'`.
  3. The transaction is considered complete upon physical payment to the delivery rider. The vendor/rider then updates the order status to `delivered`.
- **Payment Gateway:** A Razorpay integration exists (`/api/create-razorpay-order/route.ts`) but is not fully integrated into the checkout flow.

---

## 9. Scalability & Performance

- **Frontend:** Deployed on Firebase App Hosting, which is built on Google's global CDN for fast asset delivery. Next.js provides optimizations like code splitting and Server Components to reduce client-side bundle size.
- **Backend:** Firebase Firestore is designed for massive scalability and handles database scaling automatically.
- **Caching:** Next.js provides server-side caching for rendered pages and fetched data. No manual caching strategy (e.g., Redis) is currently implemented.
- **CDN:** All static assets are served via Firebase App Hosting's CDN. Images are served via Cloudinary's CDN.

---

## 10. Security Measures

- **HTTPS:** Enforced by Firebase App Hosting.
- **Input Validation:** Zod schemas are used in forms and server-side logic to validate incoming data.
- **Firestore Security Rules:** The primary security layer. Rules are configured to ensure that users can only read/write data they are authorized to access (e.g., a user can only edit their own profile; a vendor can only edit their own shop). *(Note: Security rules are managed by Firebase and are not in the project codebase).*
- **Environment Variables:** Sensitive keys (Firebase, Cloudinary) are stored in `.env` files and are not exposed to the client-side.
- **API Key Storage:** Server-side API keys are accessed only within Server Actions or API Routes.
- **SQL Injection:** Not applicable as the application uses a NoSQL database (Firestore).

---

## 11. Logging & Monitoring

- **Client-Side Errors:** Errors are logged to the browser console. `react-hot-toast` is used for user-facing notifications.
- **Server-Side Errors:** Server-side `console.error` logs can be viewed in the Firebase App Hosting logs.
- **System Health:** Monitored through the Firebase Console, which provides dashboards for Firestore usage, function executions, and hosting traffic. No dedicated third-party monitoring (e.g., Sentry, DataDog) is currently integrated.

---

## 12. Deployment & Hosting

- **Hosting:** **Firebase App Hosting**. The `apphosting.yaml` file contains basic configuration for the hosting environment.
- **CI/CD:** No automated CI/CD pipeline is configured in this repository. Deployment is manual via the Firebase CLI.
- **Environments:** The project uses a single `.env` file for environment variables. There is no distinct setup for `staging` vs. `production` environments within this codebase.

---

## 13. Limitations & Future Scope

- **Payment Gateway:** The COD model is basic. A full integration with a payment provider like Razorpay or Stripe is needed for online transactions.
- **Real-time Updates:** The application primarily uses a fetch-on-request model. Integrating real-time listeners (e.g., `onSnapshot` from Firestore) for features like live order tracking or new order notifications would be a major improvement.
- **Geocoding:** The app uses latitude/longitude for distance calculation but does not perform geocoding (converting an address string to coordinates). This is currently a manual step for vendors.
- **Testing:** The project lacks an automated testing suite (e.g., Jest, Playwright, Cypress).
- **Advanced Analytics:** The current dashboard is good, but could be enhanced with more advanced filtering, date ranges, and data visualizations.
- **Notifications:** There is no real-time notification system for vendors (new order) or riders (new delivery available).
