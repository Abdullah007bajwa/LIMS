# Analyses Screen Columns - Simple Hospital Explanation

## Overview
The Analyses screen shows all the **lab tests** that need to be performed on patient samples. Think of it like a **work queue** for lab technicians.

---

## Column Breakdown

### 1. **Analysis** (Test Name)
**What it is:** The name of the lab test to be performed.

**Hospital Example:**
- "Complete Blood Count" (CBC)
- "Hemoglobin"
- "Hematocrit"
- "Blood Glucose"
- "Cholesterol Panel"

**Purpose:** Tells the lab technician **what test** they need to run on the sample.

**In Workflow:**
- When a doctor orders tests, each test becomes an "Analysis"
- Multiple analyses can be ordered for the same sample (e.g., a blood sample might need CBC, Hemoglobin, and Hematocrit)

---

### 2. **Sample ID**
**What it is:** The unique identifier for the patient's sample (like a barcode number).

**Hospital Example:**
- AR-000030
- AR-000031
- AR-000032

**Purpose:** Links the test to the **specific sample** it came from. Like a tracking number.

**In Workflow:**
- When blood/urine/tissue is collected from a patient, it gets a unique Sample ID
- All tests for that sample share the same Sample ID
- You can click on it to see all details about that sample

---

### 3. **Result**
**What it is:** The actual test result value (the answer from the lab test).

**Hospital Example:**
- "12.5 g/dL" (for Hemoglobin)
- "45%" (for Hematocrit)
- "Normal" or "Abnormal"
- Currently shows "-" when no result has been entered yet

**Purpose:** This is the **answer** the doctor needs - the actual measurement or finding.

**In Workflow:**
- Initially empty ("-") when test is just ordered
- Lab technician enters the result after running the test
- Once verified, this result goes on the patient's report

---

### 4. **Status**
**What it is:** The current stage of the test in the lab workflow.

**Hospital Example:**
- **"registered"** (yellow dot) = Test has been ordered, waiting to be done
- **"to_be_verified"** = Test is done, waiting for supervisor to check it
- **"verified"** = Supervisor approved the result
- **"published"** = Result sent to doctor/patient

**Purpose:** Shows **where the test is** in the process - like a tracking status.

**In Workflow:**
1. Doctor orders test → Status: "registered"
2. Lab tech runs test, enters result → Status: "to_be_verified"
3. Supervisor checks result → Status: "verified"
4. Result sent to doctor → Status: "published"

---

### 5. **Method**
**What it is:** The specific lab procedure or equipment used to perform the test.

**Hospital Example:**
- "Automated Hematology Analyzer"
- "ELISA"
- "PCR"
- "Manual Microscopy"
- Currently shows "-" if no method assigned yet

**Purpose:** Documents **how** the test was performed (important for quality control and reproducibility).

**In Workflow:**
- Different tests use different methods
- Some tests can be done multiple ways
- Method is usually assigned when test is set up

---

### 6. **Actions**
**What it is:** Buttons to perform actions on the test.

**Hospital Example:**
- **"Verify"** button = Supervisor approves the result
- **"Edit"** button = Change the result (only before verification)
- **"View Details"** = See full information about the test

**Purpose:** Quick actions to move the test through the workflow.

**In Workflow:**
- Lab tech clicks "Edit" to enter results
- Supervisor clicks "Verify" to approve
- Anyone can click to view full details

---

## Real-World Hospital Workflow Example

**Scenario:** Doctor orders a Complete Blood Count (CBC) for patient John Doe

1. **Sample Collected:** Blood drawn, labeled "AR-000030"
2. **Analysis Created:** 
   - Analysis: "Complete Blood Count"
   - Sample ID: AR-000030
   - Status: "registered" (yellow)
   - Result: "-" (not done yet)
   - Method: "-" (not assigned yet)

3. **Lab Tech Receives Sample:**
   - Opens the analysis
   - Assigns method: "Automated Hematology Analyzer"
   - Runs the test on the machine
   - Enters result: "WBC: 7.2, RBC: 4.5, HGB: 14.2"
   - Status changes to: "to_be_verified"

4. **Supervisor Reviews:**
   - Opens the analysis
   - Checks if result makes sense
   - Clicks "Verify" button
   - Status changes to: "verified"

5. **Result Published:**
   - System generates report
   - Status changes to: "published"
   - Doctor receives the results

---

## Why This Matters

- **Tracking:** Know exactly where each test is in the process
- **Accountability:** See who did what and when
- **Quality:** Ensure results are checked before going to doctors
- **Efficiency:** Lab techs can see their work queue at a glance
- **Patient Safety:** Prevents mistakes by requiring verification before results are released

---

## Common Questions

**Q: Why are some columns empty ("-")?**
A: The test hasn't reached that stage yet. For example, "Result" is empty until the lab tech runs the test.

**Q: Can I change a result after it's verified?**
A: Usually no - that's the point of verification. It ensures results are accurate before doctors see them. Only supervisors can make changes after verification.

**Q: What if I see multiple analyses with the same Sample ID?**
A: That's normal! One sample (like a blood draw) can have multiple tests ordered on it (CBC, Hemoglobin, Hematocrit, etc.).

**Q: What does the yellow dot mean?**
A: It's a visual indicator that the test is in "registered" status - waiting to be worked on.

