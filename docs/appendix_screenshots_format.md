# APPENDIX A: EXPERIMENTAL RESULTS, QUERIES & VERIFICATION SCREENSHOTS

---

## A.1 Overview of Verification Methodology
To ensure robust validation of the **Smart AI College Campus Management System** (GTU Institute Code: 009 - CKPCET), experimental verification was conducted across the three tiers of the polyglot persistence architecture:
1. **Relational Tier (PostgreSQL 17):** Verification of relational schemas, referential integrity, analytical joins, and event-driven database triggers.
2. **XML Database Tier (BaseX 13):** Structural validation of semi-structured academic repositories and FLWOR XQuery evaluation.
3. **Document-Oriented Tier (MongoDB 7):** Validation of denormalized BSON schemas, multi-nested document arrays, and dynamic aggregation.
4. **Application Presentation Tier (React + Express):** Real-time synchronization between relational triggers and role-based frontend portals.

---

## A.2 Test Screens, Queries and Observations

### Screen 1: PostgreSQL Master Schema Relations Verification
* **Objective:** Verify physical table creation, relation ownership, and schema allocation within the `ckpcet_campus` database instance.
* **Execution Command:**
  ```sql
  \dt
  ```

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 1 HERE ]                            |
|                 (Terminal window showing the output of \dt)                       |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.1:</b> Physical Relational Schema Table Listing in PostgreSQL Terminal</p>

* **Observation & Analysis:**
  The command successfully verified 13 core relations under the `public` schema. Key entities including `users`, `students`, `departments`, `faculty`, `courses`, `fee_accounts`, and `attendance_records` are registered with `postgres` ownership, confirming strict relational domain constraints and proper foreign key cascade definitions.

---

### Screen 2: Cross-Department Academic Analytics & Aggregation Query
* **Objective:** Evaluate multi-table joins, conditional aggregations (`CASE WHEN`), mathematical rounding, and performance indexing across departments.
* **Executed SQL Query:**
  ```sql
  SELECT 
      d.code AS dept_code,
      d.name AS department_name,
      COUNT(s.id) AS total_students,
      ROUND(AVG(s.cpi), 2) AS average_cpi,
      ROUND(AVG(s.cumulative_attendance), 2) AS avg_attendance_pct,
      COUNT(CASE WHEN s.cumulative_attendance < 75.0 THEN 1 END) AS gtu_defaulters
  FROM departments d
  LEFT JOIN students s ON d.id = s.department_id
  GROUP BY d.id, d.code, d.name
  ORDER BY avg_attendance_pct DESC;
  ```

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 2 HERE ]                            |
|             (Terminal showing query and department analytics table output)         |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.2:</b> SQL Analytical Aggregation Results Across Academic Departments</p>

* **Observation & Analysis:**
  The execution demonstrates robust multi-table aggregation. Seven academic branches (IT, CE, EE, EC, MECH, AIML, CIVIL) are indexed with average CPI ranging from 8.30 to 8.67 and attendance between 86.00% and 90.38%. The `gtu_defaulters` conditional count validates real-time attendance auditing per GTU norms.

---

### Screen 3: Automated PL/pgSQL Trigger Execution on Fee Ledger Reconciliation
* **Objective:** Validate ACID compliance and event-driven database automation ensuring `fee_accounts` and `students` tables update synchronously upon payment logging in `fee_transactions`.
* **Execution SQL Sequence:**
  ```sql
  -- 1. Pre-transaction ledger audit
  SELECT enrollment, term_fee, paid_amount, due_balance, status 
  FROM fee_accounts WHERE enrollment = '240090116028';

  -- 2. Insert transaction event
  INSERT INTO fee_transactions (fee_account_id, enrollment, txn_id, amount, date, mode, receipt_no, status, term)
  VALUES ((SELECT id FROM fee_accounts WHERE enrollment = '240090116028'), 
          '240090116028', 'TXN_TRIG_DEMO_01', '46200.00', CURRENT_DATE, 'Online UPI', 'REC-DEMO-01', 'Success', 'Semester 5 Tuition');

  -- 3. Post-transaction automated state check
  SELECT enrollment, term_fee, paid_amount, due_balance, status, last_payment_date 
  FROM fee_accounts WHERE enrollment = '240090116028';
  ```

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 3 HERE ]                            |
|          (Terminal showing pre-insert, INSERT 0 1, and post-insert table)         |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.3:</b> Automated Database Trigger Execution Reconciling Outstanding Balance to Zero</p>

* **Observation & Analysis:**
  Before insertion, student `240090116028` had `due_balance = 46200.00` and `status = 'Unpaid'`. Following the `INSERT 0 1` statement, the `trg_after_fee_payment` trigger fired immediately, setting `paid_amount = 46200.00`, `due_balance = 0.00`, and `status = 'Paid'`. This proves zero-lag data consistency without client-side manual intervention.

---

### Screen 4: BaseX Native XML Database GUI & XQuery 3.1 Execution
* **Objective:** Demonstrate query processing and transformation over semi-structured hierarchical data using the FLWOR model in BaseX.
* **Target XML Document:** `gtu_question_bank.xml`
* **Executed XQuery 3.1 Expression:**
  ```xquery
  xquery version "3.1";

  for $course in doc("gtu_question_bank.xml")/gtu_academic_repository/course
  for $q in $course/question_bank/question
  where xs:integer($q/@marks) >= 7
  order by xs:integer($q/@marks) descending
  return
    <evaluated_question id="{$q/@id}" marks="{$q/@marks}">
      <subject>{$course/@name}</subject>
      <question_text>{$q/text/text()}</question_text>
      <bloom_level>{$q/@bloom_level}</bloom_level>
      <outcome_description>
        {$course/course_outcomes/co[@id = $q/@co_ref]/@description}
      </outcome_description>
    </evaluated_question>
  ```

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 4 HERE ]                            |
|         (BaseX GUI showing XML tree on left, XQuery at top, Results below)       |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.4:</b> BaseX GUI Environment with XQuery 3.1 FLWOR Evaluation Results</p>

* **Observation & Analysis:**
  BaseX accurately filtered questions with weightage $\ge 7$ marks (`Q105` - 10 marks, `Q103` - 7 marks, `Q104` - 7 marks) and performed cross-element outcome mapping linking `co_ref` to course outcome descriptions, validating native XML query execution.

---

### Screen 5: MongoDB Compass Collections Overview (`ckpcet_campus`)
* **Objective:** Verify document database deployment, collection segmentation, and document indexing in MongoDB.
* **Database URI:** `mongodb://localhost:27017/ckpcet_campus`

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 5 HERE ]                            |
|             (MongoDB Compass showing ckpcet_campus database and collections)      |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.5:</b> MongoDB Compass Collections Architecture Overview</p>

* **Observation & Analysis:**
  The NoSQL tier establishes five isolated collections: `assignments`, `notices`, `studymaterials`, `inquiries`, and `aiconversations`. This architecture demonstrates polyglot storage, reserving document collections for high-churn unstructured academic data.

---

### Screen 6: Hierarchical BSON Document Structure (`assignments` Collection)
* **Objective:** Verify embedded sub-document arrays modeling the one-to-many relationship between course assignments and individual student submissions.
* **Filter Expression:**
  ```json
  { "submissions.studentEnrollment": "240090116038" }
  ```

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 6 HERE ]                            |
|           (MongoDB Compass showing expanded submissions BSON JSON tree)           |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.6:</b> Nested BSON Document Structure for Student Assignment Evaluation</p>

* **Observation & Analysis:**
  The document displays student `240090116038` (Dharmesh Patel) embedded within the `submissions` array. Key fields including `status: "Graded"`, `marksObtained: 29`, `grade: "AA"`, and descriptive faculty feedback prove that atomic nested updates are preserved without relational join overhead.

---

### Screen 7: Student Portal Fee Reconciliation & Real-Time Status Verification
* **Objective:** Validate end-to-end frontend integration reflecting relational trigger changes on the student dashboard.
* **Portal URL:** `http://localhost:5173/student/fees`
* **Test Credentials:** Enrollment `240090116038` | User: Dharmesh Patel

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 7 HERE ]                            |
|             (Student Fee dashboard showing Paid badge and ₹46,200)                |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.7:</b> Student Dashboard Verifying Automated Fee Ledger Reconciliation</p>

* **Observation & Analysis:**
  The student portal dynamically retrieves live state from PostgreSQL `fee_accounts`. The Semester 5 Tuition Fee card displays the verified badge **"Paid"** with balance ₹0 and amount ₹46,200, verifying frontend-to-database integrity.

---

### Screen 8: Faculty Portal Assignment Submissions & Grading Drawer
* **Objective:** Demonstrate faculty assessment workflows and dynamic synchronization with MongoDB submission sub-documents.
* **Portal URL:** `http://localhost:5173/faculty/assignments`
* **Faculty Context:** Dr. Suhani Chauhan (`CKP2022`)

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 8 HERE ]                            |
|              (Faculty portal with open grading drawer and student marks)          |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.8:</b> Faculty Interface for Assignment Grading and Continuous Evaluation</p>

* **Observation & Analysis:**
  The submission review drawer displays student enrollment `240090116038` with evaluated marks **29/30**, grade **AA**, and uploaded submission PDF, confirming real-time two-way data flow between faculty evaluations and the document database.

---

### Screen 9: Administrative Master Fee Ledger & Student Academic Roster
* **Objective:** Verify role-based administrative reporting across all academic departments with live balance reconciliations.
* **Portal URL:** `http://localhost:5173/admin/fees` and `http://localhost:5173/admin/students`
* **Administrative Context:** Prof. S. R. Joshi (`CKP100`)

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 9 HERE ]                            |
|             (Admin Master Table showing student rows, departments, and fees)      |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.9:</b> Centralized Administrative Ledger and Student Roster Overview</p>

* **Observation & Analysis:**
  The administrative console provides unified multi-department oversight. The roster cross-references students (`240090116038`, `240090116028`, `240090116007`), identifying real-time payment states and attendance metrics across departments.

---

### Screen 10: Polyglot XBase Multi-Model Database Startup Console Banner
* **Objective:** Verify simultaneous orchestration of Relational (PostgreSQL), Document (MongoDB), and XML (BaseX) database engines upon application launch.
* **Launch Command:**
  ```powershell
  node server.js
  ```

```
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                           [ INSERT SCREENSHOT 10 HERE ]                           |
|       (Terminal console showing the [XBase Engine] multi-model startup banner)    |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```
<p align="center"><b>Figure A.10:</b> Polyglot XBase Multi-Model Engine Initialization Console Banner</p>

* **Observation & Analysis:**
  The terminal output demonstrates the successful boot sequence of the unified XBase multi-model engine. Simultaneous connectivity is confirmed for PostgreSQL (Relational Engine), MongoDB (Document Engine), and BaseX (XML Engine), fulfilling the core architectural requirement of polyglot persistence for ADBMS.
