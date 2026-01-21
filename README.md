# Lecture Timetable Scheduling Tool

A comprehensive web application for scheduling lectures and practicals across classrooms and labs, managing multiple departments, student years, and course types.

## Features

### Admin Functionality
- **Department Management**: Create and manage 5+ departments with floor assignments
- **Student Upload**: Bulk import students via CSV with department and year mapping
- **Subject Configuration**: 
  - Theory-only, Practical-only, or Theory + Practical subjects
  - Credit-based with customizable theory/practical hours per week
  - Core vs Optional subject designation
  - Lab requirements with PC count and required tools
- **Facility Management**:
  - Classrooms with seating capacity and projector info
  - Labs with PC count and installed software/tools
- **Professor Assignment**: Assign professors to courses with section support

### Timetable Generation
- **Constraint-based scheduling algorithm**:
  - No professor double-booking
  - No classroom/lab conflicts
  - Capacity constraints respected
  - Lab tool requirements matched
  - Core subjects scheduled consistently across departments
- **Practical sessions**: 2-hour contiguous blocks
- **Priority scheduling**: Core subjects → Practicals → Large classes

### Time Slots (Monday to Friday)
| Slot | Time |
|------|------|
| 1 | 8:45 AM - 9:45 AM |
| 2 | 9:45 AM - 10:45 AM |
| Break | 10:45 AM - 11:00 AM |
| 3 | 11:00 AM - 12:00 PM |
| 4 | 12:00 PM - 1:00 PM |
| Lunch | 1:00 PM - 1:30 PM |
| 5 | 1:30 PM - 2:30 PM |
| 6 | 2:30 PM - 3:30 PM |

### Export Options
- **Excel Export** with multiple sheets:
  - Master Timetable
  - Department-wise schedules
  - Professor-wise schedules
  - Classroom utilization
  - Lab utilization

### Filtering
View timetables filtered by:
- Department
- Professor
- Classroom
- Lab
- Year
- Section

## Technology Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Database**: IndexedDB (via Dexie.js) - runs entirely in browser
- **Excel Export**: xlsx library
- **CSV Parsing**: papaparse

## Getting Started

### Prerequisites
- Node.js >= 18
- npm >= 9

### Installation

```bash
# Navigate to project directory
cd LectureTimetable

# Install dependencies
npm install

# Start development server
npm run dev
```

The application will be available at `http://localhost:3000`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` folder, ready for deployment to your college server.

## Usage Guide

### Step 1: Create Departments
1. Go to **Departments** page
2. Add your 5 departments with floor numbers
3. Check "Humanitarian Science" for departments without year divisions

### Step 2: Upload Students
1. Go to **Students** page
2. Download the CSV template
3. Fill in student data (Roll Number, Name, Email, Department Code, Year, Semester)
4. Upload the CSV file

### Step 3: Add Subjects
1. Go to **Subjects** page
2. Add each subject with:
   - Name and Code
   - Type (Theory/Practical/Both)
   - Credits
   - Theory hours per week
   - Practical hours per week
   - Mark as Core if applicable
   - Add lab requirements if needed

### Step 4: Configure Facilities
1. Go to **Classrooms** page - Add all classrooms with capacity
2. Go to **Labs** page - Add labs with PC count and installed tools

### Step 5: Add Professors
1. Go to **Professors** page
2. Add all professors
3. Use the link icon to assign courses to professors

### Step 6: Generate Timetable
1. Go to **Generate Timetable** page
2. Verify all prerequisites are met
3. Click **Generate Timetable**
4. Review any conflicts and resolve if needed

### Step 7: View & Export
1. Go to **View Timetable** page
2. Use filters to view specific schedules
3. Click **Export to Excel** to download

## Data Persistence

All data is stored in your browser's IndexedDB. To backup:
1. Use browser developer tools
2. Go to Application → IndexedDB → LectureTimetableDB
3. Export the data

## License

MIT License - Free for educational use
