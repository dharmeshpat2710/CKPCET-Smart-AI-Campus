// GTU Examination Question Paper Generation Engine
// C.K. Pithawala College of Engineering & Technology (GTU Code: 009)

export const SUBJECT_CATALOG = {
  "Computer Networks": {
    code: "3150710",
    defaultTopics: "OSI & TCP/IP Models, IPv4/IPv6 Subnetting & CIDR, Routing Protocols (OSPF/BGP/RIP), Flow & Congestion Control, Socket Programming, Network Security",
    questions: {
      3: [
        { text: "Differentiate between connection-oriented (TCP) and connectionless (UDP) services with header overhead comparisons.", co: "CO1", bloom: "Understand" },
        { text: "Explain the role of ARP and RARP protocols in local area network communication.", co: "CO1", bloom: "Understand" },
        { text: "Define subnetting. Compute the subnet mask and host capacity for a /27 CIDR block.", co: "CO2", bloom: "Apply" },
        { text: "Explain the significance of Port numbers and Sockets in the Transport layer.", co: "CO1", bloom: "Remember" },
        { text: "State the functions of Repeaters, Hubs, Bridges, Switches, and Routers in networking.", co: "CO1", bloom: "Understand" },
      ],
      4: [
        { text: "Explain the TCP 3-way handshake process for connection establishment and 4-way termination with sequence diagrams.", co: "CO2", bloom: "Analyze" },
        { text: "Describe the Distance Vector Routing algorithm and explain how the Count-to-Infinity problem is resolved using Split Horizon.", co: "CO3", bloom: "Analyze" },
        { text: "Compare the 7 layers of OSI reference model with the 4-layer TCP/IP protocol suite.", co: "CO1", bloom: "Understand" },
        { text: "Explain the working of Domain Name System (DNS) resolution with iterative and recursive query workflows.", co: "CO2", bloom: "Understand" },
        { text: "Describe CSMA/CD and CSMA/CA channel access protocols with collision detection mechanisms.", co: "CO2", bloom: "Analyze" },
      ],
      5: [
        { text: "Explain Go-Back-N and Selective Repeat ARQ sliding window protocols with sequence diagrams and window size calculations.", co: "CO2", bloom: "Apply" },
        { text: "Discuss OSPF (Open Shortest Path First) protocol: link-state advertisements, areas, and Dijkstra shortest path computation.", co: "CO3", bloom: "Analyze" },
        { text: "Explain the IPv4 datagram header fields and describe how packet fragmentation and reassembly is handled using Identification, Flags, and Fragment Offset.", co: "CO2", bloom: "Understand" },
        { text: "Explain Leaky Bucket and Token Bucket traffic shaping algorithms for network congestion management.", co: "CO3", bloom: "Apply" },
      ],
      7: [
        { text: "An organization is granted the network block 192.168.10.0/24. The organization requires four subnets with 60, 28, 14, and 6 usable host addresses respectively. Design a Variable Length Subnet Mask (VLSM) scheme showing subnet address, subnet mask, usable host range, and broadcast address for each subnet.", co: "CO2", bloom: "Create" },
        { text: "Explain TCP Congestion Control mechanisms in detail, including Slow Start, Congestion Avoidance, Fast Retransmit, and Fast Recovery with Congestion Window (cwnd) progression graph.", co: "CO3", bloom: "Evaluate" },
        { text: "Write a complete client-server socket program in C or Python using TCP stream sockets where the server handles multiple concurrent client requests using multithreading or select/poll.", co: "CO4", bloom: "Create" },
        { text: "Explain Border Gateway Protocol (BGP) routing policies, Autonomous Systems (AS), and compare intra-domain vs inter-domain routing architectures.", co: "CO3", bloom: "Analyze" },
      ],
      10: [
        { text: "Given an enterprise network requirement connecting three branch offices (Surat, Ahmedabad, Vadodara) across a WAN: (a) Design an IP addressing scheme using CIDR and VLSM. (b) Formulate routing policies using OSPF for internal subnets and BGP for external internet gateway. (c) Propose access control lists (ACLs) to isolate financial servers from general guest traffic.", co: "CO4", bloom: "Create" },
        { text: "Perform an in-depth analytical evaluation of Transport Layer Protocols: (a) Contrast TCP Tahoe, Reno, and Cubic congestion control algorithms. (b) Explain the SYN Flood DoS vulnerability and countermeasures (SYN cookies). (c) Discuss how QUIC (HTTP/3) over UDP mitigates Head-of-Line blocking.", co: "CO3", bloom: "Evaluate" },
      ]
    }
  },

  "Web Application Development": {
    code: "3150711",
    defaultTopics: "HTML5 & CSS Grid/Flexbox, ES6+ JavaScript, React 19 Virtual DOM & Hooks, State Management, Node.js & Express REST APIs, MongoDB Mongoose Models, JWT 2FA Authentication",
    questions: {
      3: [
        { text: "Explain the difference between `var`, `let`, and `const` in modern JavaScript with block scoping examples.", co: "CO1", bloom: "Understand" },
        { text: "What is the Virtual DOM in React, and how does the reconciliation algorithm minimize browser reflows?", co: "CO1", bloom: "Understand" },
        { text: "Explain the role of middleware functions in Express.js with `req`, `res`, and `next()` parameters.", co: "CO2", bloom: "Understand" },
        { text: "Describe the structure of a JSON Web Token (JWT): Header, Payload, and Signature.", co: "CO2", bloom: "Remember" },
        { text: "Explain Cross-Origin Resource Sharing (CORS) and why modern browsers enforce the Same-Origin Policy.", co: "CO1", bloom: "Understand" },
      ],
      4: [
        { text: "Explain JavaScript Promises and compare them with `async/await` syntax, showing proper try/catch error handling.", co: "CO1", bloom: "Apply" },
        { text: "Differentiate between Client-Side Rendering (CSR) and Server-Side Rendering (SSR) in terms of SEO and Time-to-Interactive (TTI).", co: "CO2", bloom: "Analyze" },
        { text: "Explain the React `useEffect` hook lifecycle, its dependency array variations, and how cleanup functions prevent memory leaks.", co: "CO2", bloom: "Apply" },
        { text: "Explain RESTful API design principles and HTTP status codes (200, 201, 400, 401, 403, 404, 500).", co: "CO2", bloom: "Understand" },
        { text: "Explain CSS Flexbox vs CSS Grid layouts and describe when each should be preferred in responsive UI design.", co: "CO1", bloom: "Analyze" },
      ],
      5: [
        { text: "Design a Mongoose schema and model for a Student Course Enrollment system with validation rules, timestamps, and referenced collections.", co: "CO3", bloom: "Apply" },
        { text: "Explain React Custom Hooks: how they share stateful logic between components without code duplication, with a concrete `useFetch` implementation.", co: "CO2", bloom: "Apply" },
        { text: "Describe secure session management using HTTP-only cookies vs LocalStorage for JWT storage, analyzing XSS and CSRF attack surfaces.", co: "CO3", bloom: "Analyze" },
        { text: "Explain state management in React: compare Props drilling, Context API (`createContext`, `useContext`), and Redux store architecture.", co: "CO2", bloom: "Analyze" },
      ],
      7: [
        { text: "Build a complete full-stack workflow: (a) Develop an Express.js router with JWT authentication middleware verifying role-based access for `/api/admin/students`. (b) Write the corresponding React component that fetches this endpoint, handles loading & error states with hooks, and renders a paginated responsive table.", co: "CO3", bloom: "Create" },
        { text: "Implement a complete 2FA OTP verification flow in Node.js: (a) Generate a cryptographically secure 6-digit OTP with a 10-minute expiry timestamp. (b) Dispatch via Nodemailer with HTML formatting. (c) Verify input OTP and sign a JWT authentication token upon match.", co: "CO4", bloom: "Create" },
        { text: "Design a responsive, glassmorphic student dashboard layout using CSS Grid and Flexbox with dark/light theme switching via CSS custom properties. Provide clean HTML5 markup and CSS stylesheets.", co: "CO3", bloom: "Create" },
        { text: "Explain MongoDB aggregation pipelines in detail: demonstrate `$match`, `$group`, `$lookup`, `$sort`, and `$project` stages to compute department-wise student attendance and CPI statistics.", co: "CO3", bloom: "Evaluate" },
      ],
      10: [
        { text: "Architect an end-to-end full-stack Enterprise Campus Portal: (a) Detail the frontend component hierarchy, routing, and global state management. (b) Design the REST API endpoints and middleware pipeline (rate limiting, CORS, input sanitization, JWT auth). (c) Model the database schema in MongoDB with indexing strategies for fast student search. (d) Provide deployment configuration using Docker and Nginx reverse proxy.", co: "CO4", bloom: "Create" },
        { text: "Evaluate modern web security paradigms: (a) Contrast Content Security Policy (CSP), Cross-Site Scripting (XSS), and Cross-Site Request Forgery (CSRF) vulnerabilities with code examples and mitigation headers. (b) Implement an automated rate-limiting middleware in Express to protect login endpoints against brute-force attacks. (c) Explain SSL/TLS termination and HTTPS best practices.", co: "CO3", bloom: "Evaluate" },
      ]
    }
  },

  "Advanced Database Management System": {
    code: "3150710",
    defaultTopics: "Normalization (1NF-BCNF, 4NF), Transaction Processing & ACID, Concurrency Control (2PL, Timestamp), Recovery (WAL, ARIES), B+ Tree Indexing, Query Optimization, Stored Procedures",
    questions: {
      3: [
        { text: "Define Functional Dependency and differentiate between trivial and non-trivial functional dependencies.", co: "CO1", bloom: "Remember" },
        { text: "State the ACID properties of database transactions and explain why durability is crucial.", co: "CO1", bloom: "Understand" },
        { text: "Differentiate between Dense indexing and Sparse indexing with diagrammatic examples.", co: "CO1", bloom: "Understand" },
        { text: "Explain the phantom read problem and how transaction isolation levels address it.", co: "CO2", bloom: "Understand" },
        { text: "What is a schedule in DBMS? Distinguish between serial and non-serial schedules.", co: "CO1", bloom: "Understand" },
      ],
      4: [
        { text: "Explain Boyce-Codd Normal Form (BCNF) and compare it with 3NF. Provide an example of a 3NF relation that violates BCNF.", co: "CO2", bloom: "Analyze" },
        { text: "Explain Two-Phase Locking (2PL) protocol. Contrast basic 2PL, strict 2PL, and rigorous 2PL regarding cascading rollbacks.", co: "CO2", bloom: "Analyze" },
        { text: "Explain Write-Ahead Logging (WAL) and checkpointing in crash recovery.", co: "CO2", bloom: "Understand" },
        { text: "Describe the architecture of distributed database management systems (DDBMS) and data fragmentation strategies.", co: "CO1", bloom: "Understand" },
        { text: "Explain View Serializability vs Conflict Serializability and how precedence graphs detect conflicts.", co: "CO2", bloom: "Analyze" },
      ],
      5: [
        { text: "Consider relation R(A, B, C, D, E) with FDs: F = {A -> BC, CD -> E, B -> D, E -> A}. Find all candidate keys and compute the minimal canonical cover of F.", co: "CO3", bloom: "Apply" },
        { text: "Construct a B+ Tree index of order 3 for the key sequence [10, 20, 30, 40, 50, 60, 70, 80]. Show node splits and resulting tree height step by step.", co: "CO3", bloom: "Apply" },
        { text: "Explain the ARIES recovery algorithm in detail: Analysis, Redo, and Undo passes with Log Sequence Numbers (LSN).", co: "CO3", bloom: "Analyze" },
        { text: "Write an SQL Stored Procedure and Trigger for maintaining automated audit logs when student marks are updated.", co: "CO4", bloom: "Apply" },
      ],
      7: [
        { text: "Given relation R(A, B, C, D, E, F) with functional dependencies: F = {AB -> C, C -> D, D -> E, E -> F, F -> B}. (a) Determine all candidate keys of R. (b) Find the highest normal form of R. (c) Decompose R into BCNF ensuring lossless join decomposition and examine dependency preservation.", co: "CO3", bloom: "Evaluate" },
        { text: "Explain Concurrency Control mechanisms: (a) Formulate the Timestamp Ordering Protocol and explain Thomas' Write Rule. (b) Compare deadlock prevention schemes: Wait-Die vs Wound-Wait. (c) Illustrate deadlock detection using Wait-For Graphs (WFG).", co: "CO3", bloom: "Analyze" },
        { text: "Explain Query Processing and Optimization: (a) Show how a high-level SQL query is converted into Relational Algebra Expression. (b) Apply heuristic optimization transformation rules to push selection and projection operators down the parse tree. (c) Compare nested loop join vs hash join.", co: "CO3", bloom: "Evaluate" },
        { text: "Contrast Relational Databases (RDBMS) with NoSQL document stores (MongoDB) and columnar stores (Cassandra): evaluate schema flexibility, CAP theorem tradeoffs (Consistency, Availability, Partition Tolerance), and horizontal scaling.", co: "CO4", bloom: "Evaluate" },
      ],
      10: [
        { text: "Design an institutional enterprise database architecture for CKPCET Smart Campus: (a) Model the normalized relational schema (up to BCNF) covering Students, Faculty, Courses, Attendance, and Exams. (b) Specify clustered and non-clustered B+ Tree indexes for optimizing frequent student query filters. (c) Formulate transactional boundaries with isolation levels to prevent race conditions during fee payment. (d) Write SQL triggers to prevent duplicate course registrations.", co: "CO4", bloom: "Create" },
        { text: "Perform a comprehensive analytical study of Database Crash Recovery: (a) Detail Write-Ahead Logging (WAL) rules and fuzzy checkpointing. (b) Trace the ARIES recovery algorithm through Analysis, Redo, and Undo phases after a system crash given a specific transaction log sequence. (c) Evaluate media recovery and shadow paging techniques.", co: "CO3", bloom: "Evaluate" },
      ]
    }
  },

  "Analysis & Design of Algorithms": {
    code: "3150703",
    defaultTopics: "Asymptotic Notations (Big-O, Omega, Theta), Divide & Conquer, Greedy Algorithms, Dynamic Programming (LCS, Knapsack), Graph Algorithms (Dijkstra, Kruskal), Backtracking, NP-Completeness",
    questions: {
      3: [
        { text: "Define Big-O, Big-Omega, and Big-Theta asymptotic notations with mathematical bounds.", co: "CO1", bloom: "Remember" },
        { text: "State the Master Theorem for solving divide-and-conquer recurrence relations.", co: "CO1", bloom: "Remember" },
        { text: "What is the Principle of Optimality in Dynamic Programming?", co: "CO1", bloom: "Understand" },
        { text: "Differentiate between Greedy technique and Dynamic Programming approach.", co: "CO1", bloom: "Understand" },
        { text: "Define P, NP, NP-Hard, and NP-Complete problem classes.", co: "CO1", bloom: "Remember" },
      ],
      4: [
        { text: "Solve the recurrence relation T(n) = 2T(n/2) + O(n) using the Recursion Tree method and verify using Master Theorem.", co: "CO2", bloom: "Apply" },
        { text: "Explain QuickSort algorithm and analyze its best-case, average-case, and worst-case time complexities. How does randomized pivot selection prevent worst-case performance?", co: "CO2", bloom: "Analyze" },
        { text: "Compare Prim's and Kruskal's algorithms for Minimum Spanning Trees (MST) in terms of data structures and running times.", co: "CO2", bloom: "Analyze" },
        { text: "Explain Huffman Coding algorithm for lossless data compression with a prefix code tree example.", co: "CO2", bloom: "Apply" },
        { text: "Explain the 8-Queens problem using the Backtracking paradigm with state-space tree representation.", co: "CO2", bloom: "Apply" },
      ],
      5: [
        { text: "Given sequences X = <A, B, C, B, D, A, B> and Y = <B, D, C, A, B, A>, compute the Longest Common Subsequence (LCS) using Dynamic Programming. Show table construction and backtracking steps.", co: "CO3", bloom: "Apply" },
        { text: "Solve the 0/1 Knapsack problem using Dynamic Programming for knapsack capacity W = 8 and items with weights [2, 3, 4, 5] and values [3, 4, 5, 6].", co: "CO3", bloom: "Apply" },
        { text: "Explain Dijkstra's Single-Source Shortest Path algorithm with priority queue implementation. Trace the algorithm on a weighted directed graph.", co: "CO3", bloom: "Apply" },
        { text: "Explain Matrix Chain Multiplication: formulate the recurrence relation and demonstrate the dynamic programming table for dimensions <10, 20, 30, 40, 30>.", co: "CO3", bloom: "Analyze" },
      ],
      7: [
        { text: "Explain NP-Completeness theory: (a) Define polynomial-time reduction and verify how problems are proved NP-Complete. (b) State Cook-Levin Theorem for Boolean Satisfiability (SAT). (c) Prove that the 3-SAT problem is reducible to the Clique problem or Vertex Cover problem.", co: "CO4", bloom: "Evaluate" },
        { text: "Explain the Bellman-Ford Shortest Path algorithm: (a) Write the complete algorithm and explain relaxation of edges. (b) Explain how it detects negative weight cycles unlike Dijkstra. (c) Analyze time and space complexity.", co: "CO3", bloom: "Analyze" },
        { text: "Formulate and solve the Fractional Knapsack vs 0/1 Knapsack problem: prove mathematically why the Greedy choice property holds for Fractional Knapsack but fails for 0/1 Knapsack.", co: "CO3", bloom: "Evaluate" },
        { text: "Explain String Matching algorithms: compare Naive String Matching, Knuth-Morris-Pratt (KMP) prefix function algorithm, and Rabin-Karp hashing algorithm with worst-case complexities.", co: "CO3", bloom: "Analyze" },
      ],
      10: [
        { text: "Perform an extensive comparative design analysis of Algorithm Paradigms: (a) Contrast Divide & Conquer, Greedy, Dynamic Programming, and Backtracking across subproblem structure, overlapping subproblems, and optimal substructure. (b) Formulate an algorithm for the Traveling Salesperson Problem (TSP) using Dynamic Programming and Branch-and-Bound. (c) Discuss approximation algorithms for TSP with triangle inequality.", co: "CO4", bloom: "Create" },
        { text: "Formulate Graph Flow Networks: (a) Explain Ford-Fulkerson method and Edmonds-Karp algorithm for Maximum Bipartite Matching. (b) State and prove the Max-Flow Min-Cut Theorem. (c) Demonstrate algorithm execution on a flow network with residual capacities.", co: "CO4", bloom: "Evaluate" },
      ]
    }
  },

  "Cyber Security": {
    code: "3150713",
    defaultTopics: "Symmetric & Asymmetric Encryption, AES & RSA Ciphers, SHA-256 Hashing, Digital Signatures & PKI, OWASP Top 10, Firewalls, Penetration Testing & IDS",
    questions: {
      3: [
        { text: "Differentiate between symmetric and asymmetric key cryptography with key exchange constraints.", co: "CO1", bloom: "Understand" },
        { text: "Define Denial of Service (DoS) and Distributed Denial of Service (DDoS) attacks with mitigation principles.", co: "CO1", bloom: "Remember" },
        { text: "Explain the CIA Triad (Confidentiality, Integrity, Availability) in information security.", co: "CO1", bloom: "Remember" },
        { text: "What is a cryptographic hash function? State the properties of Pre-image and Collision Resistance.", co: "CO1", bloom: "Understand" },
        { text: "Define phishing and explain multi-factor authentication (MFA/2FA) defenses.", co: "CO1", bloom: "Understand" },
      ],
      4: [
        { text: "Explain the Diffie-Hellman Key Exchange algorithm and describe how the Man-in-the-Middle attack compromises it without digital signatures.", co: "CO2", bloom: "Analyze" },
        { text: "Describe SQL Injection (SQLi) attacks: distinguish between in-band, blind, and out-of-band SQLi, and demonstrate parameterized query defenses.", co: "CO2", bloom: "Analyze" },
        { text: "Explain Cross-Site Scripting (XSS) variants: Stored, Reflected, and DOM-based XSS with sanitization techniques.", co: "CO2", bloom: "Analyze" },
        { text: "Explain Public Key Infrastructure (PKI), Certification Authorities (CA), and X.509 certificate validation chains.", co: "CO2", bloom: "Understand" },
        { text: "Contrast Packet Filtering Firewalls, Stateful Inspection Firewalls, and Next-Generation Application Firewalls (WAF).", co: "CO2", bloom: "Analyze" },
      ],
      5: [
        { text: "Explain the RSA cryptosystem: key generation, encryption, and decryption. Perform calculation for prime numbers p=7, q=11, and encryption key e=13.", co: "CO3", bloom: "Apply" },
        { text: "Explain the architecture of TLS/SSL Handshake protocol: cipher suite negotiation, server certificate verification, and pre-master secret exchange.", co: "CO3", bloom: "Analyze" },
        { text: "Explain AES (Advanced Encryption Standard) encryption round functions: SubBytes, ShiftRows, MixColumns, and AddRoundKey transformations.", co: "CO3", bloom: "Apply" },
        { text: "Describe Intrusion Detection Systems (IDS): contrast Signature-based IDS vs Anomaly-based IDS and discuss false positives.", co: "CO3", bloom: "Analyze" },
      ],
      7: [
        { text: "Design a comprehensive defense-in-depth security architecture for an enterprise university portal to mitigate OWASP Top 10 vulnerabilities (Broken Access Control, Cryptographic Failures, Injection, Insecure Design).", co: "CO4", bloom: "Create" },
        { text: "Explain Digital Signatures and Message Authentication Codes (HMAC): (a) Detail the generation and verification process using SHA-256 and asymmetric private/public keys. (b) Explain non-repudiation and replay attack prevention using timestamps and nonces.", co: "CO3", bloom: "Evaluate" },
        { text: "Explain Cryptographic Hash Algorithms: (a) Detail SHA-256 compression function and round processing. (b) Discuss Birthday Attack and mathematical probability of collision. (c) Explain password storage using Salted Bcrypt and Argon2.", co: "CO3", bloom: "Analyze" },
        { text: "Perform a vulnerability assessment and penetration testing (VAPT) workflow: describe reconnaissance, scanning (Nmap), exploitation (Metasploit), and remediation reporting.", co: "CO4", bloom: "Apply" },
      ],
      10: [
        { text: "Synthesize an enterprise cybersecurity policy and zero-trust architecture: (a) Define Zero Trust Architecture (ZTA) principles: verify explicitly, use least privilege, assume breach. (b) Design an identity and access management (IAM) solution incorporating 2FA, biometric authentication, and role-based access control (RBAC). (c) Formulate an incident response and disaster recovery plan following NIST SP 800-61 guidelines.", co: "CO4", bloom: "Create" },
        { text: "Evaluate modern cryptographic protocols and quantum risks: (a) Contrast Elliptic Curve Cryptography (ECC) with traditional RSA regarding key size and computational efficiency. (b) Explain Post-Quantum Cryptography (PQC) and Shor's algorithm impact on asymmetric cryptography. (c) Propose cryptographic migration strategies for legacy banking and university databases.", co: "CO3", bloom: "Evaluate" },
      ]
    }
  },

  "Data Science & Machine Learning": {
    code: "3150714",
    defaultTopics: "Exploratory Data Analysis, Linear/Logistic Regression, Decision Trees & Random Forests, K-Means Clustering, Neural Networks & Gradient Descent, Model Evaluation",
    questions: {
      3: [
        { text: "Differentiate between Supervised, Unsupervised, and Reinforcement Learning with industry examples.", co: "CO1", bloom: "Understand" },
        { text: "Explain the Bias-Variance tradeoff and illustrate underfitting and overfitting with diagrams.", co: "CO1", bloom: "Understand" },
        { text: "Define Confusion Matrix: write formulas for Precision, Recall, Accuracy, and F1-Score.", co: "CO2", bloom: "Apply" },
        { text: "Explain the purpose of feature scaling (StandardScaler vs MinMaxScaler) before model training.", co: "CO1", bloom: "Understand" },
        { text: "What is the difference between classification and regression tasks in machine learning?", co: "CO1", bloom: "Remember" },
      ],
      4: [
        { text: "Explain Gradient Descent optimization algorithm and explain how learning rate affects convergence.", co: "CO2", bloom: "Analyze" },
        { text: "Describe K-Means clustering algorithm step-by-step and explain how the Elbow Method determines the optimal number of clusters (k).", co: "CO2", bloom: "Apply" },
        { text: "Compare L1 Regularization (Lasso) and L2 Regularization (Ridge) in linear regression, explaining feature selection in Lasso.", co: "CO2", bloom: "Analyze" },
        { text: "Explain Decision Tree induction using Information Gain and Shannon Entropy calculations.", co: "CO2", bloom: "Apply" },
        { text: "Explain K-Fold Cross-Validation and stratified sampling for robust model evaluation.", co: "CO2", bloom: "Understand" },
      ],
      5: [
        { text: "Explain Support Vector Machines (SVM): hyperplanes, maximum margin classification, support vectors, and Kernel Trick for non-linear separation.", co: "CO3", bloom: "Analyze" },
        { text: "Explain Random Forest ensemble method: bagging, bootstrap aggregation, out-of-bag error estimation, and feature importance.", co: "CO3", bloom: "Analyze" },
        { text: "Derive the mathematical formulation of Logistic Regression with Sigmoid activation and Binary Cross-Entropy loss function.", co: "CO3", bloom: "Apply" },
        { text: "Explain Principal Component Analysis (PCA) dimensionality reduction: covariance matrix computation, eigenvectors, and variance explained.", co: "CO3", bloom: "Apply" },
      ],
      7: [
        { text: "Explain Artificial Neural Networks (ANN): (a) Detail forward propagation mathematics for a multi-layer perceptron. (b) Derive Backpropagation weight updates using chain rule of calculus. (c) Compare activation functions: Sigmoid, Tanh, ReLU, and Leaky ReLU.", co: "CO3", bloom: "Evaluate" },
        { text: "Design an end-to-end Machine Learning pipeline in Python using Scikit-Learn to predict student GTU exam pass/fail probabilities from historical attendance, mid-sem marks, and LMS engagement data. Include preprocessing, pipeline construction, cross-validation, and metrics evaluation.", co: "CO4", bloom: "Create" },
        { text: "Explain unsupervised clustering evaluation metrics: silhouette score, Davies-Bouldin index, and compare K-Means with DBSCAN density-based clustering.", co: "CO3", bloom: "Analyze" },
        { text: "Explain Natural Language Processing (NLP) foundations: tokenization, TF-IDF vectorization, word embeddings (Word2Vec), and sentiment classification workflow.", co: "CO3", bloom: "Apply" },
      ],
      10: [
        { text: "Architect an enterprise AI prediction platform for university student dropout forecasting: (a) Design the data ingestion and automated data cleaning pipeline. (b) Formulate an ensemble model combining XGBoost and Deep Neural Networks. (c) Detail model explainability using SHAP (SHapley Additive exPlanations) values. (d) Outline continuous model retraining and drift monitoring in production (MLOps).", co: "CO4", bloom: "Create" },
        { text: "Perform an extensive comparative evaluation of Deep Learning architectures: (a) Convolutional Neural Networks (CNN) for image recognition (convolution, pooling, fully connected). (b) Recurrent Neural Networks (RNN) and LSTM for sequential time-series forecasting. (c) Transformer self-attention mechanism and its superiority over RNNs.", co: "CO4", bloom: "Evaluate" },
      ]
    }
  },

  "Computer Graphics": {
    code: "3150709",
    defaultTopics: "2D/3D Transformations, Bresenham Line & Circle Algorithms, Cohen-Sutherland Clipping, Viewing Pipeline & Projections, Hidden Surface Removal, OpenGL Shaders",
    questions: {
      3: [
        { text: "Differentiate between raster scan and random scan display systems.", co: "CO1", bloom: "Understand" },
        { text: "Define aspect ratio and resolution in computer display monitors.", co: "CO1", bloom: "Remember" },
        { text: "State the advantages of Bresenham's line algorithm over DDA line algorithm.", co: "CO1", bloom: "Understand" },
        { text: "Write the 2D transformation matrix for translation, scaling, and rotation about origin.", co: "CO2", bloom: "Apply" },
        { text: "Define homogeneous coordinates and explain why they are used in affine transformations.", co: "CO1", bloom: "Understand" },
      ],
      4: [
        { text: "Explain Bresenham's Line Drawing Algorithm with mathematical decision parameter derivation for slope |m| < 1.", co: "CO2", bloom: "Analyze" },
        { text: "Describe Cohen-Sutherland Line Clipping algorithm using 4-bit region outcodes and line classification.", co: "CO2", bloom: "Apply" },
        { text: "Explain 2D Composite Transformations and prove that matrix multiplication for transformations is non-commutative.", co: "CO2", bloom: "Analyze" },
        { text: "Contrast Parallel Projection and Perspective Projection with center of projection and projection reference points.", co: "CO2", bloom: "Understand" },
        { text: "Explain Midpoint Circle Generation algorithm with initial decision parameter derivation.", co: "CO2", bloom: "Apply" },
      ],
      5: [
        { text: "Rotate a triangle with vertices A(0, 0), B(2, 2), C(4, 0) by 45 degrees counterclockwise about an arbitrary fixed point P(1, 1). Show intermediate transformation matrices and final coordinates.", co: "CO3", bloom: "Apply" },
        { text: "Explain Sutherland-Hodgman Polygon Clipping algorithm with clipping against left, right, bottom, and top window boundaries.", co: "CO3", bloom: "Apply" },
        { text: "Explain Hidden Surface Removal: contrast Object-Space vs Image-Space methods, and explain Depth-Buffer (Z-Buffer) algorithm.", co: "CO3", bloom: "Analyze" },
        { text: "Explain Bezier curves: blending functions, convex hull property, and de Casteljau algorithm for curve generation.", co: "CO3", bloom: "Apply" },
      ],
      7: [
        { text: "Explain 3D Viewing Pipeline in detail: Modeling coordinates, World coordinates, Viewing coordinates, Normalized Projection coordinates, and Device coordinates with transformation matrices.", co: "CO3", bloom: "Evaluate" },
        { text: "Explain Illumination and Shading models: (a) Ambient, Diffuse, and Specular reflection in Phong Illumination model. (b) Compare Flat shading, Gouraud shading, and Phong shading in terms of computational cost and Mach band effect.", co: "CO3", bloom: "Analyze" },
        { text: "Derive the mathematical formulation of 3D Perspective Projection matrix onto a view plane located at distance d on the z-axis with projection reference point at the origin.", co: "CO3", bloom: "Evaluate" },
        { text: "Explain the OpenGL graphics rendering pipeline: Vertex Shader, Primitive Assembly, Rasterization, Fragment Shader, and Framebuffer operations.", co: "CO4", bloom: "Create" },
      ],
      10: [
        { text: "Design a complete 3D interactive graphics simulation engine using WebGL/OpenGL: (a) Specify vertex buffers, view-model-projection (MVP) matrices, and camera view matrix. (b) Write GLSL vertex and fragment shader code implementing Blinn-Phong lighting. (c) Propose anti-aliasing (MSAA) and double buffering techniques to eliminate screen tearing.", co: "CO4", bloom: "Create" },
        { text: "Perform an in-depth comparative study of Visible Surface Detection algorithms: (a) Depth-Buffer (Z-buffer) algorithm. (b) A-Buffer algorithm. (c) Scan-Line method. (d) Binary Space Partitioning (BSP) Trees. (e) Area-Subdivision (Warnock's algorithm).", co: "CO4", bloom: "Evaluate" },
      ]
    }
  }
};

// Helper to find matching subject in catalog
export function findSubjectMatch(querySubject = "") {
  const norm = querySubject.toLowerCase();
  for (const [subjName, data] of Object.entries(SUBJECT_CATALOG)) {
    if (norm.includes(subjName.toLowerCase())) {
      return { name: subjName, data };
    }
  }
  if (norm.includes("network") || norm.includes("cn")) return { name: "Computer Networks", data: SUBJECT_CATALOG["Computer Networks"] };
  if (norm.includes("web") || norm.includes("wad") || norm.includes("react") || norm.includes("full stack")) return { name: "Web Application Development", data: SUBJECT_CATALOG["Web Application Development"] };
  if (norm.includes("database") || norm.includes("dbms") || norm.includes("adbms") || norm.includes("sql")) return { name: "Advanced Database Management System", data: SUBJECT_CATALOG["Advanced Database Management System"] };
  if (norm.includes("algo") || norm.includes("ada") || norm.includes("design")) return { name: "Analysis & Design of Algorithms", data: SUBJECT_CATALOG["Analysis & Design of Algorithms"] };
  if (norm.includes("security") || norm.includes("crypto") || norm.includes("cyber")) return { name: "Cyber Security", data: SUBJECT_CATALOG["Cyber Security"] };
  if (norm.includes("data science") || norm.includes("ml") || norm.includes("machine learning") || norm.includes("ai")) return { name: "Data Science & Machine Learning", data: SUBJECT_CATALOG["Data Science & Machine Learning"] };
  if (norm.includes("graphics") || norm.includes("cg")) return { name: "Computer Graphics", data: SUBJECT_CATALOG["Computer Graphics"] };

  // Default fallback to Web Application Development or Computer Networks
  return { name: "Computer Networks", data: SUBJECT_CATALOG["Computer Networks"] };
}

// Generate fallback questions for custom topics not in catalog
function generateCustomQuestion(mark, topic, bloom = "Apply", co = "CO3") {
  if (mark === 3) {
    return {
      text: `Define the core principles of ${topic} and explain its practical significance in engineering systems.`,
      co: "CO1",
      bloom: "Understand"
    };
  }
  if (mark === 4) {
    return {
      text: `Explain the architectural components and operational workflow of ${topic} with a suitable diagram.`,
      co: "CO2",
      bloom: "Analyze"
    };
  }
  if (mark === 5) {
    return {
      text: `Compare and contrast ${topic} with conventional approaches, highlighting key performance metrics, constraints, and trade-offs.`,
      co: co || "CO3",
      bloom: bloom || "Analyze"
    };
  }
  if (mark === 7) {
    return {
      text: `Design and evaluate an end-to-end practical engineering solution utilizing ${topic}. Provide design specifications, edge-case analysis, and verification steps.`,
      co: "CO4",
      bloom: "Evaluate / Create"
    };
  }
  return {
    text: `Synthesize an enterprise-scale architecture using ${topic}. Analyze scalability, fault tolerance, security controls, and deployment strategies for high-availability environments.`,
    co: "CO5",
    bloom: "Create"
  };
}

// Master GTU Question Paper Generator
export function generateGtuPaper({
  subject = "Computer Networks (3150710)",
  code = "",
  marks = "70 Marks (GTU End-Sem)",
  bloomLevel = "Balanced (Understand, Analyze, Apply)",
  topics = "",
  facultyName = "Prof. Suhani Chauhan",
  department = "Information Technology"
}) {
  const matched = findSubjectMatch(subject);
  const matchedSubjectName = matched.name;
  const subjectData = matched.data;
  const gtuCode = code || subjectData.code || "3150710";
  const displaySubject = `${matchedSubjectName} (${gtuCode})`;
  const displayTopics = topics.trim() || subjectData.defaultTopics;

  // Determine marks scheme
  const marksStr = String(marks);
  let totalMarks = 70;
  let examType = "GTU End-Semester Theory Examination";
  let duration = "2 Hours 30 Minutes";

  if (/\b70\b|\b70\s*Marks|\bEnd[- ]?Sem/i.test(marksStr)) {
    totalMarks = 70;
    examType = "GTU End-Semester Theory Examination";
    duration = "2 Hours 30 Minutes";
  } else if (/\b30\s*Marks|\b30M|\bMid[- ]?Sem/i.test(marksStr) || (marksStr.includes("30") && !marksStr.includes("30 min") && !marksStr.includes("30 Min"))) {
    totalMarks = 30;
    examType = "Mid-Semester Theory Examination";
    duration = "1 Hour 15 Minutes";
  } else if (/\b20\b|\b20\s*Marks|\bInternal|\bQuiz/i.test(marksStr)) {
    totalMarks = 20;
    examType = "Continuous Internal Evaluation (CIE) Quiz";
    duration = "45 Minutes";
  }

  const bank = subjectData.questions;

  // Question selection helper with rotation
  const getQ = (markVal, idx = 0) => {
    const list = bank[markVal] || [];
    if (list.length > 0) {
      return { ...list[idx % list.length], marks: markVal };
    }
    return generateCustomQuestion(markVal, displayTopics.split(",")[0] || matchedSubjectName, "Apply", `CO${idx + 1}`);
  };

  let sections = [];
  let markdownText = "";

  /* --------------------------------------------------------------------------
     1. 70 MARKS GTU END-SEMESTER SCHEME
     Standard GTU 5 Questions × 14 Marks each = 70 Marks
     -------------------------------------------------------------------------- */
  if (totalMarks === 70) {
    sections = [
      {
        sectionName: "Q.1 [Compulsory - 14 Marks]",
        instruction: "Attempt all questions.",
        questions: [
          { qNo: "Q.1(a)", ...getQ(3, 0), marks: 3 },
          { qNo: "Q.1(b)", ...getQ(4, 0), marks: 4 },
          { qNo: "Q.1(c)", ...getQ(7, 0), marks: 7 },
        ]
      },
      {
        sectionName: "Q.2 [14 Marks]",
        instruction: "Attempt Q.2(a, b, c) OR Q.2(a, b, c).",
        questions: [
          { qNo: "Q.2(a)", ...getQ(3, 1), marks: 3 },
          { qNo: "Q.2(b)", ...getQ(4, 1), marks: 4 },
          { qNo: "Q.2(c)", ...getQ(7, 1), marks: 7 },
          { isOrDivider: true, text: "--- OR ---" },
          { qNo: "Q.2(a)", ...getQ(3, 2), marks: 3 },
          { qNo: "Q.2(b)", ...getQ(4, 2), marks: 4 },
          { qNo: "Q.2(c)", ...getQ(7, 2), marks: 7 },
        ]
      },
      {
        sectionName: "Q.3 [14 Marks]",
        instruction: "Attempt Q.3(a, b, c) OR Q.3(a, b, c).",
        questions: [
          { qNo: "Q.3(a)", ...getQ(3, 3), marks: 3 },
          { qNo: "Q.3(b)", ...getQ(4, 3), marks: 4 },
          { qNo: "Q.3(c)", ...getQ(7, 3), marks: 7 },
          { isOrDivider: true, text: "--- OR ---" },
          { qNo: "Q.3(a)", ...getQ(3, 4), marks: 3 },
          { qNo: "Q.3(b)", ...getQ(4, 4), marks: 4 },
          { qNo: "Q.3(c)", ...getQ(7, 0), marks: 7 },
        ]
      },
      {
        sectionName: "Q.4 [14 Marks]",
        instruction: "Attempt Q.4(a, b, c) OR Q.4(a, b, c).",
        questions: [
          { qNo: "Q.4(a)", ...getQ(3, 2), marks: 3 },
          { qNo: "Q.4(b)", ...getQ(4, 1), marks: 4 },
          { qNo: "Q.4(c)", ...getQ(7, 1), marks: 7 },
          { isOrDivider: true, text: "--- OR ---" },
          { qNo: "Q.4(a)", ...getQ(3, 0), marks: 3 },
          { qNo: "Q.4(b)", ...getQ(4, 3), marks: 4 },
          { qNo: "Q.4(c)", ...getQ(7, 2), marks: 7 },
        ]
      },
      {
        sectionName: "Q.5 [14 Marks]",
        instruction: "Attempt Q.5(a, b, c) OR Q.5(a, b, c).",
        questions: [
          { qNo: "Q.5(a)", ...getQ(3, 4), marks: 3 },
          { qNo: "Q.5(b)", ...getQ(4, 0), marks: 4 },
          { qNo: "Q.5(c)", ...getQ(7, 3), marks: 7 },
          { isOrDivider: true, text: "--- OR ---" },
          { qNo: "Q.5(a)", ...getQ(3, 1), marks: 3 },
          { qNo: "Q.5(b)", ...getQ(4, 2), marks: 4 },
          { qNo: "Q.5(c)", ...getQ(7, 0), marks: 7 },
        ]
      }
    ];

    markdownText = `📝 **GTU End-Semester Theory Examination Paper (70 Marks)**
**Institution**: C.K. Pithawala College of Engineering & Technology, Surat (GTU Code: 009)
**Department**: ${department} | **Course**: ${displaySubject}
**Faculty Examiner**: ${facultyName} | **Duration**: 2 Hours 30 Minutes | **Total Marks**: 70
**Topics Included**: ${displayTopics}
**Bloom's Taxonomy**: ${bloomLevel}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Instructions**:
1. Attempt all five questions. Internal choices are provided within each question.
2. Figures to the right indicate full marks.
3. Make suitable assumptions wherever necessary and state them clearly.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Q.1 (14 Marks - Compulsory)**
1. (a) ${getQ(3, 0).text} (3M) [${getQ(3, 0).co} / ${getQ(3, 0).bloom}]
2. (b) ${getQ(4, 0).text} (4M) [${getQ(4, 0).co} / ${getQ(4, 0).bloom}]
3. (c) ${getQ(7, 0).text} (7M) [${getQ(7, 0).co} / ${getQ(7, 0).bloom}]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Q.2 (14 Marks)**
1. (a) ${getQ(3, 1).text} (3M) [${getQ(3, 1).co} / ${getQ(3, 1).bloom}]
2. (b) ${getQ(4, 1).text} (4M) [${getQ(4, 1).co} / ${getQ(4, 1).bloom}]
3. (c) ${getQ(7, 1).text} (7M) [${getQ(7, 1).co} / ${getQ(7, 1).bloom}]
*— OR —*
4. (a) ${getQ(3, 2).text} (3M) [${getQ(3, 2).co} / ${getQ(3, 2).bloom}]
5. (b) ${getQ(4, 2).text} (4M) [${getQ(4, 2).co} / ${getQ(4, 2).bloom}]
6. (c) ${getQ(7, 2).text} (7M) [${getQ(7, 2).co} / ${getQ(7, 2).bloom}]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Q.3 (14 Marks)**
1. (a) ${getQ(3, 3).text} (3M) [${getQ(3, 3).co} / ${getQ(3, 3).bloom}]
2. (b) ${getQ(4, 3).text} (4M) [${getQ(4, 3).co} / ${getQ(4, 3).bloom}]
3. (c) ${getQ(7, 3).text} (7M) [${getQ(7, 3).co} / ${getQ(7, 3).bloom}]
*— OR —*
4. (c) ${getQ(7, 0).text} (7M) [${getQ(7, 0).co} / ${getQ(7, 0).bloom}]
5. (b) ${getQ(4, 4).text} (4M) [${getQ(4, 4).co} / ${getQ(4, 4).bloom}]
6. (a) ${getQ(3, 4).text} (3M) [${getQ(3, 4).co} / ${getQ(3, 4).bloom}]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Q.4 (14 Marks)**
1. (a) ${getQ(3, 2).text} (3M) [${getQ(3, 2).co} / ${getQ(3, 2).bloom}]
2. (b) ${getQ(4, 1).text} (4M) [${getQ(4, 1).co} / ${getQ(4, 1).bloom}]
3. (c) ${getQ(7, 1).text} (7M) [${getQ(7, 1).co} / ${getQ(7, 1).bloom}]
*— OR —*
4. (a) ${getQ(3, 0).text} (3M) [${getQ(3, 0).co} / ${getQ(3, 0).bloom}]
5. (b) ${getQ(4, 3).text} (4M) [${getQ(4, 3).co} / ${getQ(4, 3).bloom}]
6. (c) ${getQ(7, 2).text} (7M) [${getQ(7, 2).co} / ${getQ(7, 2).bloom}]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Q.5 (14 Marks)**
1. (a) ${getQ(3, 4).text} (3M) [${getQ(3, 4).co} / ${getQ(3, 4).bloom}]
2. (b) ${getQ(4, 0).text} (4M) [${getQ(4, 0).co} / ${getQ(4, 0).bloom}]
3. (c) ${getQ(7, 3).text} (7M) [${getQ(7, 3).co} / ${getQ(7, 3).bloom}]
*— OR —*
4. (a) ${getQ(3, 1).text} (3M) [${getQ(3, 1).co} / ${getQ(3, 1).bloom}]
5. (b) ${getQ(4, 2).text} (4M) [${getQ(4, 2).co} / ${getQ(4, 2).bloom}]
6. (c) ${getQ(7, 0).text} (7M) [${getQ(7, 0).co} / ${getQ(7, 0).bloom}]`;

  /* --------------------------------------------------------------------------
     2. 30 MARKS GTU MID-SEMESTER SCHEME
     Section A: 10 Marks (Answer any 2 of 3, 5M each)
     Section B: 20 Marks (2 Compulsory questions, 10M each)
     Total = 30 Marks
     -------------------------------------------------------------------------- */
  } else if (totalMarks === 30) {
    sections = [
      {
        sectionName: "Section A: Conceptual & Analytical (10 Marks)",
        instruction: "Answer any TWO questions out of three (5 Marks each).",
        questions: [
          { qNo: "1.", ...getQ(5, 0), marks: 5 },
          { qNo: "2.", ...getQ(5, 1), marks: 5 },
          { qNo: "3.", ...getQ(5, 2), marks: 5 },
        ]
      },
      {
        sectionName: "Section B: Applied Engineering & Synthesis (20 Marks)",
        instruction: "Both questions are compulsory (10 Marks each).",
        questions: [
          { qNo: "4.", ...getQ(10, 0), marks: 10 },
          { qNo: "5.", ...getQ(10, 1), marks: 10 },
          { isOrDivider: true, text: "--- OR ---" },
          { qNo: "5.", ...getQ(7, 0), marks: 10, text: `${getQ(7, 0).text} Elaborate architectural implications and design tradeoffs.` },
        ]
      }
    ];

    markdownText = `📝 **GTU Format Mid-Semester Examination Paper (30 Marks)**
**Institution**: C.K. Pithawala College of Engineering & Technology, Surat (GTU Code: 009)
**Department**: ${department} | **Course**: ${displaySubject}
**Faculty Examiner**: ${facultyName} | **Duration**: 1 Hour 15 Minutes | **Total Marks**: 30
**Topics Included**: ${displayTopics}
**Bloom's Taxonomy**: ${bloomLevel}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Section A: Conceptual & Analytical (10 Marks - Answer Any 2)**
1. ${getQ(5, 0).text} (5M) [${getQ(5, 0).co} / ${getQ(5, 0).bloom}]
2. ${getQ(5, 1).text} (5M) [${getQ(5, 1).co} / ${getQ(5, 1).bloom}]
3. ${getQ(5, 2).text} (5M) [${getQ(5, 2).co} / ${getQ(5, 2).bloom}]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Section B: Applied Engineering & Synthesis (20 Marks - Compulsory)**
4. ${getQ(10, 0).text} (10M) [${getQ(10, 0).co} / ${getQ(10, 0).bloom}]
5. ${getQ(10, 1).text} (10M) [${getQ(10, 1).co} / ${getQ(10, 1).bloom}]
*— OR —*
${getQ(7, 0).text} Elaborate architectural implications and design tradeoffs. (10M) [${getQ(7, 0).co} / ${getQ(7, 0).bloom}]`;

  /* --------------------------------------------------------------------------
     3. 20 MARKS CONTINUOUS INTERNAL TEST SCHEME
     Section A: 10 Marks (3M + 3M + 4M)
     Section B: 10 Marks (5M + 5M)
     Total = 20 Marks
     -------------------------------------------------------------------------- */
  } else {
    sections = [
      {
        sectionName: "Section A: Conceptual Foundations (10 Marks)",
        instruction: "All questions in Section A are compulsory.",
        questions: [
          { qNo: "1(a)", ...getQ(3, 0), marks: 3 },
          { qNo: "1(b)", ...getQ(3, 1), marks: 3 },
          { qNo: "1(c)", ...getQ(4, 0), marks: 4 },
        ]
      },
      {
        sectionName: "Section B: Applied Problem Solving (10 Marks)",
        instruction: "Attempt Question 2 and Question 3 (5 Marks each).",
        questions: [
          { qNo: "2.", ...getQ(5, 0), marks: 5 },
          { qNo: "3.", ...getQ(5, 1), marks: 5 },
          { isOrDivider: true, text: "--- OR ---" },
          { qNo: "3.", ...getQ(5, 2), marks: 5 },
        ]
      }
    ];

    markdownText = `📝 **GTU Continuous Internal Assessment (CIE) Quiz Paper (20 Marks)**
**Institution**: C.K. Pithawala College of Engineering & Technology, Surat (GTU Code: 009)
**Department**: ${department} | **Course**: ${displaySubject}
**Faculty Examiner**: ${facultyName} | **Duration**: 45 Minutes | **Total Marks**: 20
**Topics Included**: ${displayTopics}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Section A: Conceptual Foundations (10 Marks)**
1. (a) ${getQ(3, 0).text} (3M) [${getQ(3, 0).co} / ${getQ(3, 0).bloom}]
2. (b) ${getQ(3, 1).text} (3M) [${getQ(3, 1).co} / ${getQ(3, 1).bloom}]
3. (c) ${getQ(4, 0).text} (4M) [${getQ(4, 0).co} / ${getQ(4, 0).bloom}]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
**Section B: Applied Problem Solving (10 Marks)**
4. ${getQ(5, 0).text} (5M) [${getQ(5, 0).co} / ${getQ(5, 0).bloom}]
5. ${getQ(5, 1).text} (5M) [${getQ(5, 1).co} / ${getQ(5, 1).bloom}]
*— OR —*
${getQ(5, 2).text} (5M) [${getQ(5, 2).co} / ${getQ(5, 2).bloom}]`;
  }

  /* --------------------------------------------------------------------------
     4. OFFICIAL GTU PRINTABLE HTML GENERATION
     -------------------------------------------------------------------------- */
  const renderQuestionsTable = (qList) => {
    let rowsHtml = "";
    for (const q of qList) {
      if (q.isOrDivider) {
        rowsHtml += `<tr><td colspan="5" style="text-align: center; font-weight: bold; background: #fafafa; padding: 6px; letter-spacing: 2px;">${q.text}</td></tr>`;
      } else {
        rowsHtml += `
        <tr>
          <td style="text-align: center; font-weight: bold;">${q.qNo}</td>
          <td>${q.text}</td>
          <td style="text-align: center; font-weight: bold;">${q.marks}</td>
          <td style="text-align: center;">${q.co || "CO1"}</td>
          <td style="text-align: center; font-size: 12px;">${q.bloom || "Understand"}</td>
        </tr>`;
      }
    }
    return rowsHtml;
  };

  let sectionsHtml = "";
  for (const sec of sections) {
    sectionsHtml += `
    <div style="margin-top: 22px;">
      <h4 style="margin: 0 0 6px 0; font-size: 15px; font-weight: bold; text-transform: uppercase;">${sec.sectionName}</h4>
      ${sec.instruction ? `<p style="margin: 0 0 8px 0; font-size: 13px; font-style: italic; color: #333;">${sec.instruction}</p>` : ""}
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
        <thead>
          <tr style="background: #f0f0f0;">
            <th style="border: 1px solid #000; padding: 7px; width: 60px; text-align: center;">Q.No</th>
            <th style="border: 1px solid #000; padding: 7px; text-align: left;">Question Description</th>
            <th style="border: 1px solid #000; padding: 7px; width: 65px; text-align: center;">Marks</th>
            <th style="border: 1px solid #000; padding: 7px; width: 55px; text-align: center;">CO</th>
            <th style="border: 1px solid #000; padding: 7px; width: 110px; text-align: center;">Bloom Level</th>
          </tr>
        </thead>
        <tbody>
          ${renderQuestionsTable(sec.questions)}
        </tbody>
      </table>
    </div>`;
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>GTU Examination Paper - ${displaySubject}</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body { font-family: 'Times New Roman', Times, serif; padding: 25px; line-height: 1.45; color: #000; background: #fff; max-width: 900px; margin: 0 auto; }
    .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
    .header h2 { margin: 0; font-size: 18px; text-transform: uppercase; letter-spacing: 0.5px; }
    .header h3 { margin: 3px 0; font-size: 14px; font-weight: normal; }
    .header .sub-header { font-size: 15px; font-weight: bold; margin-top: 6px; text-transform: uppercase; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
    .meta-table td { padding: 4px 6px; font-size: 13.5px; }
    .inst-box { font-size: 12.5px; margin-bottom: 15px; border-top: 1px dashed #444; border-bottom: 1px dashed #444; padding: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
    table, th, td { border: 1px solid #000; }
    th { font-size: 13px; }
    td { font-size: 13px; padding: 6px 8px; vertical-align: top; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h2>C.K. Pithawala College of Engineering & Technology, Surat</h2>
    <h3>Department of ${department} · Gujarat Technological University (GTU Code: 009)</h3>
    <div class="sub-header">${examType} — Academic Year 2026-27</div>
  </div>

  <table class="meta-table" style="border: none;">
    <tr style="border: none;">
      <td style="border: none; width: 50%;"><strong>Course:</strong> ${displaySubject}</td>
      <td style="border: none; width: 50%;"><strong>Date:</strong> ${new Date().toLocaleDateString("en-IN")}</td>
    </tr>
    <tr style="border: none;">
      <td style="border: none;"><strong>Faculty Examiner:</strong> ${facultyName}</td>
      <td style="border: none;"><strong>Total Marks:</strong> ${totalMarks} Marks</td>
    </tr>
    <tr style="border: none;">
      <td style="border: none;"><strong>Exam Scheme:</strong> ${marks}</td>
      <td style="border: none;"><strong>Time Duration:</strong> ${duration}</td>
    </tr>
    <tr style="border: none;">
      <td style="border: none;" colspan="2"><strong>Syllabus Coverage:</strong> ${displayTopics}</td>
    </tr>
  </table>

  <div class="inst-box">
    <strong>Instructions for Candidates:</strong><br/>
    1. Attempt all questions according to internal options specified.<br/>
    2. Figures to the right indicate full marks.<br/>
    3. Make suitable assumptions wherever necessary and state them clearly.<br/>
    4. Course Outcomes (COs) and Bloom's Cognitive Levels are mapped for outcome-based compliance.
  </div>

  ${sectionsHtml}

  <div style="margin-top: 25px; text-align: center; font-size: 13px; border-top: 1px solid #000; padding-top: 10px;">
    <strong>*** End of Question Paper — GTU Code: 009 ***</strong>
  </div>
</body>
</html>`;

  return {
    success: true,
    totalMarks,
    examType,
    duration,
    displaySubject,
    gtuCode,
    displayTopics,
    sections,
    markdownText,
    html
  };
}
