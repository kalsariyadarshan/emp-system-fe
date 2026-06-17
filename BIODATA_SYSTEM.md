# Biodata Management System

A full-stack application for managing and generating biodata for security personnel. The system provides CRUD functionality for biodata records and PDF generation capabilities.

## Features

### Backend (NestJS + MongoDB)

- **CRUD Operations**: Create, read, update, and delete biodata records
- **PDF Generation**: Generate well-formatted PDF biodata documents using Puppeteer
- **Authentication**: JWT-based authentication system
- **Data Validation**: Comprehensive input validation using class-validator
- **Search & Pagination**: Advanced search and pagination capabilities

### Frontend (Next.js + React)

- **Responsive UI**: Clean, modern interface built with Tailwind CSS
- **Form Management**: Advanced form handling with react-hook-form and Yup validation
- **Data Management**: Complete CRUD interface for biodata records
- **PDF Download**: Direct PDF download functionality
- **Search & Filter**: Real-time search and filtering capabilities

## Biodata Fields

The system manages the following biodata fields:

### Personal Information

- Name
- Father's Name
- Mother's Name
- Date of Birth
- Height
- Weight
- Education

### Contact & Address

- Permanent Address
- Local Address
- Aadhar Number (unique)
- Mobile Number

### Employment Information

- Unit Deployed At
- Deployed Date
- Post/Position
- Employee ID

### Nominee & Reference

- Nominee Name
- Nominee Relation
- Reference Person Name

### Additional

- Photo upload capability

## API Endpoints

### Biodata Management

- `GET /biodata` - Get all biodata records (with pagination and search)
- `GET /biodata/:id` - Get biodata by ID
- `POST /biodata` - Create new biodata record
- `PATCH /biodata/:id` - Update biodata record
- `DELETE /biodata/:id` - Delete biodata record
- `GET /biodata/:id/pdf` - Generate and download PDF

## PDF Generation

The system generates professional PDF documents that match the format shown in the reference image, including:

- Company header with contact information
- Professional layout with photo section
- All biodata fields properly formatted
- Signature sections for authorized personnel
- Employee ID display

## Getting Started

### Backend Setup

1. Navigate to the backend directory
2. Install dependencies: `npm install`
3. Set up environment variables
4. Start the development server: `npm run start:dev`

### Frontend Setup

1. Navigate to the frontend directory
2. Install dependencies: `npm install`
3. Set up environment variables (API URL)
4. Start the development server: `npm run dev`

## Dependencies

### Backend

- NestJS framework
- MongoDB with Mongoose
- Puppeteer for PDF generation
- Handlebars for HTML templating
- JWT authentication
- Class-validator for validation

### Frontend

- Next.js framework
- React Hook Form for form management
- Yup for validation
- Tailwind CSS for styling
- Lucide React for icons
- Axios for API communication

## Usage

1. **Authentication**: Login to the system using existing credentials
2. **Dashboard**: Access the main dashboard with quick actions
3. **Biodata Management**: Navigate to the biodata section
4. **Add Records**: Use the "Add New Biodata" button to create records
5. **Edit Records**: Click the edit icon to modify existing records
6. **View Records**: Click the view icon to see detailed information
7. **Download PDF**: Use the download icon to generate PDF documents
8. **Search**: Use the search bar to find specific records
9. **Delete**: Use the delete icon to remove records (with confirmation)

## Security Features

- JWT-based authentication
- Input validation and sanitization
- Unique constraints on Aadhar numbers
- Protected API endpoints
- Client-side form validation

## Future Enhancements

- Bulk operations (import/export)
- Advanced reporting features
- Photo management improvements
- Audit trail functionality
- Role-based access control
- Email notifications
