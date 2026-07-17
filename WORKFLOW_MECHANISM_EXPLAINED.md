# Workflow State Transitions - Complete Mechanism Explained

## 📋 Overview

Your LIMS has a **complete workflow system** that automatically manages how samples and analyses move through different states. Here's how it works:

---

## 🔄 Sample Workflow States & Transitions

### **State Flow Diagram:**

```
┌─────────────────┐
│ sample_registered│  ← Initial state when sample is created
│  (Sample Due)    │
└────────┬─────────┘
         │
         │ User clicks "Receive" button
         │ + Provides sample condition
         ▼
┌─────────────────┐
│ sample_received │  ← Sample received in lab
│   (Received)     │
└────────┬─────────┘
         │
         │ AUTOMATIC: When ALL analyses are submitted
         │ (All analyses → "to_be_verified" state)
         ▼
┌─────────────────┐
│ to_be_verified  │  ← Ready for Lab Manager to verify
│(To be Verified) │
└────────┬─────────┘
         │
         │ User clicks "Verify" button
         │ (Lab Manager verifies all results)
         ▼
┌─────────────────┐
│    verified     │  ← Results verified by Lab Manager
│   (Verified)    │
└────────┬─────────┘
         │
         │ User clicks "Publish" button
         │ (Results sent to client)
         ▼
┌─────────────────┐
│    published    │  ← Final state - Results published
│   (Published)   │
└─────────────────┘
```

---

## 🎯 How Each Transition Works

### **1. Receive (sample_registered → sample_received)**

**Who:** Lab technician receiving samples  
**How:**
- User clicks **"Receive"** button on sample detail screen
- Dialog asks for **sample condition** (Good, Acceptable, Poor, etc.)
- Backend validates transition is allowed
- Sets `date_received = now()`
- Changes state to `sample_received`

**Code Location:**
- **Frontend:** `ui/lib/screens/samples/sample_detail_screen.dart` → `_receiveSample()`
- **Backend:** `windows-port/app/api/v1/samples.py` → `transition_sample()` with `transition="receive"`

---

### **2. Submit (sample_received → to_be_verified)**

**Who:** Automatic (system)  
**How:**
- **Automatic trigger:** When ALL analyses in the sample are submitted
- Each analysis is submitted individually by analyst
- When last analysis is submitted, system checks: "Are all analyses submitted?"
- If YES → Sample automatically moves to `to_be_verified`
- If NO → Sample stays in `sample_received`

**Code Location:**
- **Backend:** `windows-port/app/api/v1/analyses.py` → `submit_analysis()` (lines 328-337)
- **Logic:** After each analysis submission, checks if all analyses are in `to_be_verified`, `verified`, or `published` states

**Example:**
```
Sample AR-000001 has 3 analyses:
- Analysis 1: Submit → state = "to_be_verified" ✅
- Analysis 2: Submit → state = "to_be_verified" ✅
- Analysis 3: Submit → state = "to_be_verified" ✅
→ System automatically: Sample state = "to_be_verified" 🎉
```

---

### **3. Verify (to_be_verified → verified)**

**Who:** Lab Manager / Verifier  
**How:**
- User clicks **"Verify"** button on sample detail screen
- System checks: Are ALL analyses verified?
- If YES → Sample moves to `verified`
- Sets `date_verified = now()`
- **Cannot go back** after verification (enforced)

**Code Location:**
- **Frontend:** `ui/lib/screens/samples/sample_detail_screen.dart` → `_verifySample()`
- **Backend:** `windows-port/app/api/v1/samples.py` → `transition_sample()` with `transition="verify"`

**Business Rule:**
- Sample can only be verified if ALL analyses are verified
- Enforced in `WorkflowService._can_transition_sample()`

---

### **4. Publish (verified → published)**

**Who:** Lab Manager  
**How:**
- User clicks **"Publish"** button on sample detail screen
- Opens publish dialog (can add notes)
- Sets `date_published = now()`
- Results are now visible to client
- Final state - cannot be changed

**Code Location:**
- **Frontend:** `ui/lib/screens/samples/sample_detail_screen.dart` → `_publishSample()`
- **Backend:** `windows-port/app/api/v1/samples.py` → `transition_sample()` with `transition="publish"`

---

## 🔬 Analysis Workflow States & Transitions

### **Analysis State Flow:**

```
┌──────────────┐
│  registered  │  ← Created with sample
└──────┬───────┘
       │
       │ Option 1: Assign to worksheet
       ▼
┌──────────────┐
│   assigned   │  ← Assigned to worksheet
└──────┬───────┘
       │
       │ Option 2: Direct submission
       │
       │ Analyst enters result + clicks "Submit"
       ▼
┌──────────────┐
│to_be_verified│  ← Result submitted, waiting for verification
└──────┬───────┘
       │
       │ Lab Manager clicks "Verify" (on analysis or batch)
       ▼
┌──────────────┐
│   verified   │  ← Verified by Lab Manager
└──────┬───────┘
       │
       │ (Optional) Can publish individual analysis
       ▼
┌──────────────┐
│   published  │  ← Published
└──────────────┘
```

---

## 🎮 How Users Trigger State Changes

### **For Samples:**

| State | Button Location | Who Can Do It |
|-------|----------------|--------------|
| **Receive** | Sample detail screen → "Receive" button | Lab Technician |
| **Submit** | **AUTOMATIC** - No button needed | System (when all analyses submitted) |
| **Verify** | Sample detail screen → "Verify" button | Lab Manager |
| **Publish** | Sample detail screen → "Publish" button | Lab Manager |

### **For Analyses:**

| State | Button Location | Who Can Do It |
|-------|----------------|--------------|
| **Submit** | Manage Results tab → "Submit" button | Analyst |
| **Verify** | Sample detail screen → "Batch Verify" or individual verify | Lab Manager |
| **Publish** | (Usually done at sample level) | Lab Manager |

---

## 🔍 Where the Code Lives

### **Backend (Python/FastAPI):**

1. **Workflow Service** (`windows-port/app/services/workflow_service.py`)
   - Validates if transitions are allowed
   - Checks business rules (e.g., "all analyses must be verified")
   - Defines transition rules

2. **Sample Transitions** (`windows-port/app/api/v1/samples.py`)
   - `POST /samples/{id}/transitions/{transition}` - Perform transition
   - `GET /samples/{id}/transitions` - Get available transitions

3. **Analysis Transitions** (`windows-port/app/api/v1/analyses.py`)
   - `POST /analyses/{id}/transitions/submit` - Submit analysis
   - `POST /analyses/{id}/transitions/verify` - Verify analysis
   - **Auto-progression:** Lines 328-337 check if sample should auto-advance

4. **Event Handlers** (`windows-port/app/services/event_handlers.py`)
   - Listens for analysis events
   - Can trigger automatic sample state changes

### **Frontend (Flutter/Dart):**

1. **Sample Detail Screen** (`ui/lib/screens/samples/sample_detail_screen.dart`)
   - `_receiveSample()` - Receive button handler
   - `_verifySample()` - Verify button handler
   - `_publishSample()` - Publish button handler
   - `_buildWorkflowActions()` - Shows buttons based on current state

2. **Manage Results Tab** (`ui/lib/components/organisms/manage_results_tab.dart`)
   - `_saveResult()` - Save/Submit analysis results
   - When "Submit" clicked → Calls `/analyses/{id}/transitions/submit`

---

## ⚙️ Automatic State Progression Logic

### **Key Automatic Transitions:**

1. **Sample: received → to_be_verified**
   - **Trigger:** When ALL analyses are submitted
   - **Code:** `windows-port/app/api/v1/analyses.py` lines 328-337
   ```python
   # After analysis is submitted:
   all_submitted = all(
       a.review_state in ['to_be_verified', 'verified', 'published']
       for a in sample.analyses
   )
   if all_submitted and sample.review_state == 'sample_received':
       sample.set_workflow_state('to_be_verified', current_user.username)
   ```

2. **Sample: to_be_verified → verified** (when all analyses verified)
   - **Trigger:** Event handler when analysis is verified
   - **Code:** `windows-port/app/services/event_handlers.py` lines 15-48
   - **Note:** Currently checks if all verified, but sample verify is manual

---

## ✅ What's Fully Implemented

### **✅ Sample Workflow:**
- ✅ Receive transition (with condition)
- ✅ Automatic submit (when all analyses submitted)
- ✅ Manual verify (with validation)
- ✅ Manual publish
- ✅ State validation (can't skip steps)
- ✅ Date tracking (received, verified, published)
- ✅ Permission checking

### **✅ Analysis Workflow:**
- ✅ Submit transition (from registered/assigned)
- ✅ Verify transition (from to_be_verified)
- ✅ Result validation
- ✅ Automatic sample progression
- ✅ Batch operations

### **✅ UI Components:**
- ✅ Receive dialog with condition selection
- ✅ Verify button (appears when state = to_be_verified)
- ✅ Publish button (appears when state = verified)
- ✅ Batch verify dialog
- ✅ Workflow diagram showing current state
- ✅ State-based button visibility

---

## 🎯 Real-World Example Flow

### **Complete Sample Lifecycle:**

1. **Sample Created** (AR-000001)
   - State: `sample_registered`
   - 3 analyses created (CBC, Hb, WBC)
   - All analyses: `registered`

2. **Lab Receives Sample**
   - Technician clicks "Receive"
   - Selects condition: "Good"
   - State: `sample_received` ✅
   - Date: `2025-11-21 10:00`

3. **Analyst Works on Analyses**
   - Analyst enters result for CBC → Clicks "Submit"
   - CBC analysis: `to_be_verified` ✅
   - Sample still: `sample_received` (waiting for other analyses)
   
   - Analyst enters result for Hb → Clicks "Submit"
   - Hb analysis: `to_be_verified` ✅
   - Sample still: `sample_received` (waiting for WBC)
   
   - Analyst enters result for WBC → Clicks "Submit"
   - WBC analysis: `to_be_verified` ✅
   - **AUTOMATIC:** Sample → `to_be_verified` 🎉 (all analyses submitted!)

4. **Lab Manager Verifies**
   - Lab Manager clicks "Verify" button
   - System verifies all 3 analyses
   - Sample state: `verified` ✅
   - Date: `2025-11-21 14:00`

5. **Results Published**
   - Lab Manager clicks "Publish"
   - Sample state: `published` ✅
   - Date: `2025-11-21 15:00`
   - Client can now see results

---

## 🔐 Business Rules Enforced

### **Sample Transitions:**

1. **Receive:**
   - ✅ Can only receive from `sample_registered`
   - ✅ Requires `sample_condition` to be provided

2. **Submit (Auto):**
   - ✅ Only happens when ALL analyses are submitted
   - ✅ Sample must be in `sample_received` state

3. **Verify:**
   - ✅ Can only verify from `to_be_verified`
   - ✅ Requires ALL analyses to be verified
   - ✅ Cannot go back after verification

4. **Publish:**
   - ✅ Can only publish from `verified`
   - ✅ Final state - cannot be changed

### **Analysis Transitions:**

1. **Submit:**
   - ✅ Requires result to be entered
   - ✅ Can submit from `registered` or `assigned`
   - ✅ Triggers automatic sample check

2. **Verify:**
   - ✅ Can only verify from `to_be_verified`
   - ✅ Requires result to exist

---

## 🎨 UI Indicators

### **Workflow Diagram:**
- Shows current state with colored circles
- Yellow = Current/Active
- Brown/Green = Completed
- Gray = Not yet reached

### **Buttons:**
- Buttons only appear when transition is allowed
- Disabled if conditions not met
- Color-coded by action type

### **Progress Bar:**
- Shows percentage of analyses completed
- Updates automatically as analyses are submitted

---

## 📝 Summary

**YES, the entire workflow mechanism is fully implemented!**

✅ **Manual Transitions:**
- Receive (user clicks button)
- Verify (user clicks button)
- Publish (user clicks button)

✅ **Automatic Transitions:**
- Submit (automatic when all analyses submitted)

✅ **Validation:**
- State machine enforces correct flow
- Business rules prevent invalid transitions
- Permission checking based on user roles

✅ **UI Integration:**
- Buttons appear based on current state
- Workflow diagram shows progress
- Clear feedback on actions

The system is **enterprise-ready** with complete workflow automation! 🚀

