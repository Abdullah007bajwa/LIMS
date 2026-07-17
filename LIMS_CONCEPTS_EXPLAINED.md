# LIMS Concepts Explained in Simple Terms

## 📋 Worksheets

### What is a Worksheet?
Think of a **worksheet** like a **"to-do list"** or **"work order"** for a lab analyst. It's a way to organize multiple analyses (tests) that need to be done together.

### Real-World Example:
Imagine you're a lab technician working on blood samples:
- You have 20 blood samples that all need a "Complete Blood Count" (CBC) test
- Instead of doing them one by one randomly, you create a **worksheet** called "Morning CBC Batch"
- You assign all 20 CBC analyses to this worksheet
- Now you can work through them systematically, enter results, and track progress

### How Worksheets Work:
1. **Create Worksheet**: Give it a title (e.g., "Morning CBC Batch")
2. **Assign Analyses**: Add individual analyses (tests) to the worksheet
3. **Work on It**: Analyst enters results for all analyses in the worksheet
4. **Track Progress**: See how many analyses are done vs. pending

### Connection to Samples & Analyses:
- **Sample** = The physical item (e.g., blood tube labeled "AR-000001")
- **Analysis** = The test to perform (e.g., "CBC" test on that blood)
- **Worksheet** = Groups multiple analyses together for efficient work

**Flow:**
```
Sample (AR-000001) 
  └─> Has 3 Analyses (CBC, Hb, WBC)
      └─> All 3 Analyses assigned to Worksheet (WS-000001)
          └─> Analyst works on worksheet, enters all results at once
```

---

## 🔬 Partitions (Aliquots)

### What is a Partition?
A **partition** is when you **physically split one sample into multiple smaller parts**. Each part is called a "partition" or "aliquot."

### Real-World Example:
You receive a large blood sample (100ml) that needs multiple different tests:
- Some tests need 5ml
- Some tests need 10ml  
- Some tests need 2ml

Instead of using the whole sample for one test, you:
1. **Create partitions**: Split the 100ml into smaller containers
2. **Label them**: PT-001, PT-002, PT-003 (Partition 1, 2, 3)
3. **Use each partition** for different tests or different instruments

### Why Use Partitions?
- **Preserve original sample**: Keep the main sample intact
- **Parallel testing**: Run multiple tests simultaneously on different partitions
- **Storage**: Store partitions in different locations or conditions
- **Retesting**: Keep partitions for quality control or retesting

### How Partitions Work in LIMS:
1. **Create Partition**: From a sample detail screen, click "Create Partition"
2. **Auto-labeling**: System creates PT-001, PT-002, etc. automatically
3. **Track separately**: Each partition can have its own analyses and workflow
4. **Link to parent**: Always know which sample the partition came from

### Example Workflow:
```
Original Sample: AR-000001 (100ml blood)
  ├─> Partition PT-001 (20ml) → Used for CBC test
  ├─> Partition PT-002 (30ml) → Used for Chemistry panel
  └─> Partition PT-003 (50ml) → Stored for future retesting
```

---

## 📎 Attachments

### What are Attachments?
**Attachments** are files (PDFs, images, documents) that you upload and link to a sample, analysis, or other object in the system.

### Real-World Examples:
- **Barcode PDF**: Upload the printed barcode label
- **Photos**: Take a photo of the sample condition
- **Documents**: Upload client instructions or special handling notes
- **Reports**: Attach external reports or certificates

### How Attachments Work:
1. **Upload**: Click "Upload" button, select a file
2. **Store**: File is saved on the server
3. **Link**: File is linked to the sample/analysis
4. **View/Download**: Anyone with access can view or download the file

---

## 🔄 How LIMS Systems Work Together

### Typical Workflow:

```
1. SAMPLE REGISTRATION
   └─> Client sends sample → Lab receives it → Create sample record (AR-000001)

2. SAMPLE RECEPTION  
   └─> Check sample condition → Record condition → Sample ready for testing

3. CREATE PARTITIONS (if needed)
   └─> Split sample into PT-001, PT-002, etc. for different tests

4. ADD ANALYSES
   └─> Define what tests to run (CBC, pH, etc.) on the sample

5. CREATE WORKSHEET
   └─> Group multiple analyses together → Assign to analyst

6. ASSIGN TO WORKSHEET
   └─> Add analyses from different samples to one worksheet

7. ENTER RESULTS
   └─> Analyst works through worksheet → Enters all results

8. VERIFY & PUBLISH
   └─> Supervisor verifies results → Results published to client
```

### Key Relationships:

```
Sample
  ├─> Has many Analyses (tests to perform)
  ├─> Has many Partitions (physical splits)
  └─> Has many Attachments (files)

Analysis
  ├─> Belongs to one Sample
  └─> Can be assigned to one Worksheet

Worksheet
  └─> Contains many Analyses (from different samples)

Partition
  └─> Belongs to one parent Sample
```

---

## 💡 Why This Matters

### Worksheets:
- **Efficiency**: Work on multiple tests together
- **Organization**: Group related work
- **Tracking**: See progress at a glance
- **Quality Control**: Add QC samples to worksheets

### Partitions:
- **Sample Preservation**: Don't use entire sample for one test
- **Parallel Processing**: Run multiple tests simultaneously
- **Compliance**: Track sample chain of custody
- **Retesting**: Keep backup partitions

### Attachments:
- **Documentation**: Keep all related files together
- **Evidence**: Photos of sample condition
- **Communication**: Share documents with team
- **Compliance**: Store certificates and reports

---

## 🎯 Quick Reference

| Concept | Simple Explanation | When to Use |
|---------|-------------------|-------------|
| **Worksheet** | Work order for grouping analyses | When you want to batch process multiple tests |
| **Partition** | Physical split of a sample | When sample needs to be divided for different tests |
| **Attachment** | File linked to sample/analysis | When you need to store documents, photos, or reports |

---

## 📚 Industry Standard (SENAITE/Plone)

This LIMS follows the **SENAITE** architecture, which is used by thousands of laboratories worldwide. The concepts of worksheets, partitions, and attachments are standard in professional laboratory information management systems.

