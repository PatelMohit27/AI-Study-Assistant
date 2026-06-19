import { GoogleGenerativeAI } from '@google/generative-ai';
import { Quiz, Flashcard, StudyPlan, PDFDocument } from '../types';

const apiKey = process.env.GEMINI_API_KEY || (typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') : null);

// Initialize Gemini client if API key is provided
let aiClient: any = null;
if (apiKey) {
  try {
    aiClient = new GoogleGenerativeAI(apiKey);
  } catch (err) {
    console.error("Failed to initialize GoogleGenerativeAI client:", err);
  }
}

// Smart Mock Knowledge Base for College Subjects
const SUBJECT_KNOWLEDGE: Record<string, {
  summary: string;
  chapters: string[];
  topics: string[];
  difficult: string[];
  faqs: Array<{ q: string; a: string }>;
  qa: Array<{ keywords: string[]; answer: string }>;
}> = {
  'computer networks': {
    summary: 'A comprehensive study of physical medium routing, routing algorithms, transport reliability, and DNS systems.',
    chapters: ['Introduction & Physical Layer', 'Data Link Layer & local network frames', 'Network Layer routing & IP addressing', 'Transport Layer TCP flow control'],
    topics: ['OSI Model vs TCP/IP Stack', 'IP Subnetting and CIDR notation', 'Dijkstra Link-State Algorithm', 'BGP Convergence Rules', 'TCP Congestion Window and Handshake'],
    difficult: ['Subnet design and VLSM calculation', 'BGP path vector updates & loop avoidance', 'TCP Congestion Avoidance math'],
    faqs: [
      { q: 'What is the purpose of the ARP protocol?', a: 'Address Resolution Protocol (ARP) maps a dynamic 32-bit IPv4 address to a static 48-bit physical MAC address on a local area network segment.' },
      { q: 'What is DNS?', a: 'Domain Name System (DNS) is a hierarchical distributed naming system that translates human-readable hostnames (like google.com) into machine-routed IP addresses.' }
    ],
    qa: [
      {
        keywords: ['osi', 'layer', '7', 'model'],
        answer: 'The OSI model has 7 layers:\n1. **Physical**: Transmits raw bitstreams over a physical medium.\n2. **Data Link**: Organizes bits into frames and handles local MAC-to-MAC delivery.\n3. **Network**: Routes packets across subnets (IP addressing).\n4. **Transport**: Manages end-to-end reliability, ordering, and flow control (TCP/UDP).\n5. **Session**: Manages sessions between applications.\n6. **Presentation**: Handles data formatting, translation, and encryption.\n7. **Application**: Direct interface to software user agents (HTTP, FTP, SMTP).'
      },
      {
        keywords: ['subnetting', 'subnet', 'cidr', 'mask'],
        answer: 'Subnetting divides a single large network into smaller logical subnets to save IP address space and restrict broadcast domains. In CIDR notation (e.g., `/24`), the number indicates how many bits are dedicated to the network prefix. For example, a `/26` prefix uses 26 bits for the network and leaves 6 bits for hosts, offering $2^6 - 2 = 62$ assignable host IP addresses per subnet.'
      },
      {
        keywords: ['tcp', 'udp', 'difference', 'compare'],
        answer: 'Here is a comparison of TCP and UDP:\n\n| Feature | TCP (Transmission Control Protocol) | UDP (User Datagram Protocol) |\n| :--- | :--- | :--- |\n| **Connection** | Connection-oriented (Handshake) | Connectionless |\n| **Reliability** | Guaranteed delivery, ordering, retransmission | Best-effort, no ordering, packets can drop |\n| **Flow Control** | Yes (sliding window, congestion window) | None |\n| **Speed** | Slower (due to headers and acknowledgments) | Extremely fast (low overhead) |\n| **Use Cases** | Web browsing (HTTP), Email, SSH | Video streaming, Gaming, DNS queries |'
      }
    ]
  },
  'database management systems': {
    summary: 'A course explaining structural relational schema design, functional dependency mappings, normalized formats, and SQL structures.',
    chapters: ['Relational Model Concept', 'Functional Dependencies & Normalization', 'SQL Queries & Subqueries', 'Transaction ACID & Concurrency Control'],
    topics: ['Entity Relationship Diagrams', '3NF vs Boyce-Codd Normal Form', 'Index trees (B+ Trees)', 'Read/Write Locks and Transaction isolation levels'],
    difficult: ['Determining candidate keys from functional dependencies', 'Decomposing tables to BCNF while preserving dependencies'],
    faqs: [
      { q: 'What does atomic attributes mean in database normalization?', a: 'Atomic attributes are attributes that contain a single indivisible data value. Multivalued lists or nested sets are prohibited.' },
      { q: 'What is a database transaction?', a: 'A database transaction is a logical unit of processing that performs reads/writes. It must satisfy ACID properties to keep databases in a stable state.' }
    ],
    qa: [
      {
        keywords: ['normalization', '1nf', '2nf', '3nf', 'bcnf'],
        answer: 'Normalization is the structured process of organizing database fields to minimize redundancy:\n- **1NF (First Normal Form)**: All column fields must contain atomic (indivisible) values. No repeating groups.\n- **2NF (Second Normal Form)**: Must be in 1NF, and all non-key attributes must be fully functionally dependent on the primary key (no partial key dependencies).\n- **3NF (Third Normal Form)**: Must be in 2NF, and no non-key attribute can transitively depend on the primary key.\n- **BCNF (Boyce-Codd Normal Form)**: Stricter than 3NF. For every functional dependency $X \\rightarrow Y$, $X$ must be a super key.'
      },
      {
        keywords: ['acid', 'transaction', 'isolation'],
        answer: 'A database transaction must respect the **ACID** properties:\n- **Atomicity**: The transaction must succeed fully or rollback completely ("All or Nothing").\n- **Consistency**: The database must transition from one valid state to another, obeying all integrity constraints.\n- **Isolation**: Concurrent execution of transactions must leave the database in the same state as if they were run sequentially.\n- **Durability**: Once committed, data remains saved even in the event of power loss or crash.'
      },
      {
        keywords: ['index', 'b+ tree', 'b tree'],
        answer: 'A database **Index** is a data structure (typically a B+ Tree) that speeds up data retrieval queries. A **B+ Tree** keeps data sorted and allows search, sequential access, insertion, and deletion in logarithmic $O(\\log n)$ time. It is highly optimized for disk storage because it has a large branching factor, minimizing disk I/O operations.'
      }
    ]
  },
  'data structures & algorithms': {
    summary: 'A comprehensive study of data modeling trees, graphs, sorting runtimes, and memory recursion strategies.',
    chapters: ['Linear structures (Lists, Stacks, Queues)', 'Trees & Graphs representations', 'Searching & Sorting Runtimes', 'Dynamic Programming and Greedy strategies'],
    topics: ['Binary Search Trees (BST)', 'Graph Traversal (DFS/BFS)', 'Dijkstra Shortest Path Engine', 'Memoized Fibonacci and Knapsack solutions'],
    difficult: ['Optimal substructure in Dynamic Programming', 'Graph cut partitioning algorithms'],
    faqs: [
      { q: 'What is the time complexity of QuickSort?', a: 'Average case is $O(n \\log n)$, but worst case can degrade to $O(n^2)$ if the pivot selection consistently splits arrays poorly.' },
      { q: 'What is a Hash Map?', a: 'A Hash Map resolves keys to bucket indices using a hash function, supporting average $O(1)$ lookup, insertion, and delete runtimes.' }
    ],
    qa: [
      {
        keywords: ['dynamic programming', 'dp', 'memoization'],
        answer: '**Dynamic Programming (DP)** is an algorithmic technique that solves complex problems by breaking them down into simpler, overlapping subproblems. It solves each subproblem once and stores the result to prevent redundant computations. The two main approaches are:\n1. **Top-Down (Memoization)**: Uses standard recursion and a hash table/array lookup cache. If a state has been computed, it is returned immediately.\n2. **Bottom-Up (Tabulation)**: Avoids recursion by building an iterative table from base cases up to the final target.'
      },
      {
        keywords: ['dijkstra', 'shortest path', 'graph'],
        answer: '**Dijkstra\'s Algorithm** finds the shortest path from a source vertex to all other vertices in a weighted graph with non-negative edge weights. It uses a greedy approach, maintaining a set of visited vertices and a priority queue of distances. At each step, it visits the vertex with the minimum distance, updates (relaxes) its neighbors, and repeats. Time complexity is $O((V + E) \\log V)$ when implemented with a binary heap.'
      }
    ]
  }
};

export const aiService = {
  // --- GENERAL CHAT / QUESTION ANSWERING ---
  async askAI(question: string, context?: { subject?: string; documentText?: string }): Promise<string> {
    const query = question.toLowerCase();
    
    // 1. If Gemini client is initialized, make actual API call
    if (aiClient) {
      try {
        const model = aiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const systemPrompt = `You are an expert college AI Tutor. Your goal is to explain difficult academic subjects to students clearly, using bullet points, tables, markdown math notation where appropriate, and structured explanations.
        ${context?.subject ? `The active subject is: ${context.subject}.` : ''}
        ${context?.documentText ? `Use the following document text context to answer: \n\n${context.documentText}\n\n` : ''}`;
        
        const result = await model.generateContent([systemPrompt, question]);
        return result.response.text();
      } catch (err) {
        console.error("Gemini API call failed, falling back to mock AI:", err);
      }
    }

    // 2. Mock AI Logic
    // Allow a 1-second delay to simulate network/AI generation and look professional
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Try to find subject-specific content
    const activeSubject = context?.subject?.toLowerCase() || '';
    const subjectData = SUBJECT_KNOWLEDGE[activeSubject] || 
      Object.values(SUBJECT_KNOWLEDGE).find(data => query.includes(data.chapters[0].split(' ')[0].toLowerCase())) ||
      SUBJECT_KNOWLEDGE['computer networks']; // default fallback

    // Match keywords
    const match = subjectData.qa.find(item => 
      item.keywords.some(kw => query.includes(kw))
    );

    if (match) {
      return match.answer;
    }

    // Default responses based on question type
    if (query.includes('summarize') || query.includes('summary')) {
      return `### Summary of ${context?.subject || 'the Selected Context'}\n\n${subjectData.summary}\n\nKey takeaways include:\n- **Foundational Concepts**: Core theoretical paradigms and components.\n- **Algorithmic Methods**: Analytical techniques and step-by-step procedures.\n- **Application Design**: Trade-offs, constraints, and standard implementation schemas.`;
    }

    if (query.includes('quiz') || query.includes('mcq') || query.includes('questions')) {
      return `I can generate interactive quizzes for you in the **Quiz Generator** tab! You can customize the question format (MCQ, True/False, Fill in the blanks) and test your knowledge with real-time feedback.`;
    }

    if (query.includes('flashcard')) {
      return `You can study terms with swipeable, flip-ready card decks in the **Flashcards** tab! I generate flashcards automatically from your uploaded notes.`;
    }

    // General fallback
    return `### Response from AI Study Tutor

You asked: "${question}"

Here is an analysis regarding this topic in the context of **${context?.subject || 'University Studies'}**:

1. **Core Concept**: This topic is central to understanding the syllabus. It connects to theoretical constructs as well as practical problem-solving.
2. **Key Requirements**:
   - Understand the basic axioms and models.
   - Trace the flow of variables or protocols.
   - Practice analyzing sample questions and edge cases.
3. **Study Strategy**:
   - Read the summary in the **Library** tab.
   - Test your understanding using the **Quiz Generator**.
   - Create cards in the **Flashcards** tab for memorizing key terms.

*Note: Since the Gemini API key is not configured, this response is generated by the local study helper module.*`;
  },

  // --- PDF ANALYSIS ---
  async analyzePDF(title: string, subject: string): Promise<Partial<PDFDocument>> {
    if (aiClient) {
      try {
        const model = aiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `Analyze this PDF document title: "${title}" under the subject: "${subject}". 
        Generate a JSON response with the following keys:
        - chapters: array of 3-5 chapter names
        - important_topics: array of 3-5 key topics to study
        - difficult_topics: array of 2-3 complex topics
        - faqs: array of 2 objects containing {question, answer}
        - summary: a 3-4 sentence high-level summary of the document.
        Make sure the response is valid JSON only.`;
        
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        // Extract JSON if model wraps in code block
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (err) {
        console.error("Gemini PDF analysis failed, falling back to mock:", err);
      }
    }

    // Mock PDF Analysis
    await new Promise(resolve => setTimeout(resolve, 1500));
    const subKey = subject.toLowerCase();
    const data = SUBJECT_KNOWLEDGE[subKey] || SUBJECT_KNOWLEDGE['computer networks'];

    return {
      chapters: data.chapters.map(c => `Chapter: ${c}`),
      important_topics: data.topics,
      difficult_topics: data.difficult,
      faqs: data.faqs.map(f => ({ question: f.q, answer: f.a })),
      summary: `Analyzed document "${title}". This syllabus material covers fundamental theoretical topics in ${subject}. It lists essential reference architectures, provides exercises, and identifies sections containing common exam-style questions.`
    };
  },

  // --- QUIZ GENERATION ---
  async generateQuiz(subject: string, count: number, difficulty: "Easy" | "Medium" | "Hard"): Promise<Omit<Quiz, 'id' | 'completed_at' | 'score' | 'user_id'>> {
    if (aiClient) {
      try {
        const model = aiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `Generate a quiz on the subject "${subject}" with difficulty "${difficulty}".
        Generate exactly ${count} multiple choice questions.
        Return the response as a JSON array where each object has these exact keys:
        - question: the question text
        - option_a: option A text
        - option_b: option B text
        - option_c: option C text
        - option_d: option D text
        - correct_answer: one character ("A", "B", "C", or "D")
        Make sure the response is valid JSON only (no markdown code blocks).`;
        
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const questions = JSON.parse(jsonMatch[0]);
          return {
            title: `${subject} - AI Generated ${difficulty} Quiz`,
            subject,
            difficulty,
            total: questions.length,
            questions: questions.map((q: any) => ({
              question: q.question,
              option_a: q.option_a,
              option_b: q.option_b,
              option_c: q.option_c,
              option_d: q.option_d,
              correct_answer: q.correct_answer
            }))
          };
        }
      } catch (err) {
        console.error("Gemini Quiz generation failed, falling back to mock:", err);
      }
    }

    // Mock Quiz Generation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Select questions based on subject
    const normalizedSub = subject.toLowerCase();
    let baseQuestions = [
      { question: `Which of the following is a key element of ${subject}?`, a: "Standard concept A", b: "Standard concept B", c: "Standard concept C", d: "All of the above", correct: "D" },
      { question: `In ${subject}, what is the main purpose of analysis?`, a: "Redundancy optimization", b: "Error reporting", c: "Performance tracking", d: "Syntactic structure", correct: "A" },
      { question: `Which design pattern is most commonly associated with ${subject}?`, a: "Structural layering", b: "Dynamic evaluation", c: "Functional recursion", d: "None of the above", correct: "A" }
    ];

    if (normalizedSub.includes('network')) {
      baseQuestions = [
        { question: 'Which OSI layer manages MAC addresses and local segment delivery?', a: 'Physical Layer', b: 'Data Link Layer', c: 'Network Layer', d: 'Session Layer', correct: 'B' },
        { question: 'What is the network address of a host with IP 192.168.1.50 and subnet mask 255.255.255.0?', a: '192.168.1.0', b: '192.168.1.255', c: '192.168.0.0', d: '192.168.1.50', correct: 'A' },
        { question: 'Which protocol is connectionless and does not perform retransmission?', a: 'TCP', b: 'HTTP', c: 'UDP', d: 'FTP', correct: 'C' },
        { question: 'What port is default for HTTP secure connection (HTTPS)?', a: '80', b: '22', c: '443', d: '8080', correct: 'C' },
        { question: 'Which routing protocol is categorized as a link-state routing algorithm?', a: 'RIP', b: 'OSPF', c: 'BGP', d: 'EIGRP', correct: 'B' }
      ];
    } else if (normalizedSub.includes('database') || normalizedSub.includes('dbms')) {
      baseQuestions = [
        { question: 'Which normal form eliminates partial key functional dependencies?', a: '1NF', b: '2NF', c: '3NF', d: 'BCNF', correct: 'B' },
        { question: 'What does the "I" stand for in ACID transaction properties?', a: 'Integration', b: 'Isolation', c: 'Inheritance', d: 'Indexability', correct: 'B' },
        { question: 'Which type of database join returns all rows from the left table, and matching rows from the right table?', a: 'INNER JOIN', b: 'RIGHT JOIN', c: 'LEFT JOIN', d: 'FULL JOIN', correct: 'C' },
        { question: 'In a B+ Tree index, where are the actual data records or pointers stored?', a: 'Only in the leaf nodes', b: 'Only in the root node', c: 'Distributed across internal nodes', d: 'In the index header', correct: 'A' },
        { question: 'Which constraint enforces referential integrity between two relations?', a: 'PRIMARY KEY', b: 'UNIQUE', c: 'FOREIGN KEY', d: 'CHECK', correct: 'C' }
      ];
    } else if (normalizedSub.includes('data structure') || normalizedSub.includes('dsa') || normalizedSub.includes('algorithm')) {
      baseQuestions = [
        { question: 'What is the average time complexity of searching a value in a balanced Binary Search Tree?', a: 'O(1)', b: 'O(n)', c: 'O(log n)', d: 'O(n log n)', correct: 'C' },
        { question: 'Which data structure follows the Last-In-First-Out (LIFO) access pattern?', a: 'Queue', b: 'Stack', c: 'Linked List', d: 'Heap', correct: 'B' },
        { question: 'What algorithm is commonly used to find the shortest path in a graph from a single source vertex?', a: 'Dijkstra Algorithm', b: 'Kruskal Algorithm', c: 'KMP Algorithm', d: 'MergeSort', correct: 'A' },
        { question: 'What is the space complexity of an in-place Bubble Sort algorithm?', a: 'O(1)', b: 'O(n)', c: 'O(log n)', d: 'O(n^2)', correct: 'A' },
        { question: 'Which programming paradigm solves problems by caching solutions to overlapping subproblems?', a: 'Greedy approach', b: 'Divide and conquer', c: 'Dynamic Programming', d: 'Backtracking', correct: 'C' }
      ];
    }

    // Limit to the requested count, pad if needed
    const selectedQuestions = [];
    for (let i = 0; i < count; i++) {
      const q = baseQuestions[i % baseQuestions.length];
      selectedQuestions.push({
        question: count > baseQuestions.length ? `${q.question} (Set ${Math.floor(i / baseQuestions.length) + 1})` : q.question,
        option_a: q.a,
        option_b: q.b,
        option_c: q.c,
        option_d: q.d,
        correct_answer: q.correct
      });
    }

    return {
      title: `${subject} - AI Generated ${difficulty} Quiz`,
      subject,
      difficulty,
      total: count,
      questions: selectedQuestions as any[]
    };
  },

  // --- STUDY PLAN GENERATION ---
  async generateStudyPlan(subject: string, daysCount: number): Promise<Omit<StudyPlan, 'id' | 'user_id'>> {
    if (aiClient) {
      try {
        const model = aiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `Generate a structured study plan for the subject "${subject}" lasting exactly ${daysCount} days.
        Provide a JSON response representing an object with:
        - subject: string
        - totalDays: number
        - days: array of objects containing:
          - dayNumber: number
          - topic: string
          - tasks: array of strings representing action items to complete
        Make sure the response is valid JSON only.`;
        
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            subject: parsed.subject || subject,
            start_date: new Date().toISOString().split('T')[0],
            end_date: new Date(Date.now() + (daysCount - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            totalDays: daysCount,
            days: parsed.days.map((d: any, idx: number) => ({
              id: `spd-gen-${Date.now()}-${idx}`,
              dayNumber: d.dayNumber,
              date: new Date(Date.now() + (idx) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              topic: d.topic,
              tasks: d.tasks.map((t: string, tIdx: number) => ({
                id: `t-gen-${Date.now()}-${idx}-${tIdx}`,
                text: t,
                completed: false
              }))
            }))
          };
        }
      } catch (err) {
        console.error("Gemini Study Plan generation failed, falling back to mock:", err);
      }
    }

    // Mock Study Plan Generation
    await new Promise(resolve => setTimeout(resolve, 1800));

    const subKey = subject.toLowerCase();
    const knowledge = SUBJECT_KNOWLEDGE[subKey] || SUBJECT_KNOWLEDGE['computer networks'];

    const planDays = [];
    for (let i = 0; i < daysCount; i++) {
      const topic = knowledge.chapters[i % knowledge.chapters.length] || `Advanced Topic ${i + 1}`;
      const subTopic = knowledge.topics[i % knowledge.topics.length] || `Key Concept`;
      planDays.push({
        id: `spd-gen-${Date.now()}-${i}`,
        dayNumber: i + 1,
        date: new Date(Date.now() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        topic: `${topic} (${subTopic})`,
        tasks: [
          { id: `t-gen-${Date.now()}-${i}-0`, text: `Review notes on ${subTopic}`, completed: false },
          { id: `t-gen-${Date.now()}-${i}-1`, text: `Solve past exam questions on this topic`, completed: false },
          { id: `t-gen-${Date.now()}-${i}-2`, text: `Take a 5-question mock quiz`, completed: false }
        ]
      });
    }

    return {
      subject,
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date(Date.now() + (daysCount - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      totalDays: daysCount,
      days: planDays
    };
  }
};
