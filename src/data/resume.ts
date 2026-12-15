export interface ResumeLink {
  label: string;
  display: string;
  href: string;
  external: boolean;
}

export interface ResumeEducation {
  degree: string;
  period: string;
  institution: string;
  score: string;
}

export interface ResumeSkillCategory {
  category: string;
  items: string[];
}

export interface ResumeExperience {
  role: string;
  period: string;
  organization: string;
  highlights: string[];
}

export interface ResumeProject {
  title: string;
  subtitle: string;
  liveUrl: string;
  liveDisplay: string;
  bullets: string[];
}

export interface ResumeData {
  name: string;
  location: string;
  phone: string;
  phoneHref: string;
  email: string;
  emailHref: string;
  pdfPath: string;
  pdfFileName: string;
  links: ResumeLink[];
  objective: string;
  education: ResumeEducation[];
  skills: ResumeSkillCategory[];
  experience: ResumeExperience[];
  projects: ResumeProject[];
  hackathonsAndAchievements: string[];
  extraCurricular: string[];
}

export const resumeData: ResumeData = {
  name: 'SUJAL SULE',
  location: 'MHOW, Indore, Madhya Pradesh',
  phone: '+91 9826953183',
  phoneHref: 'tel:+919826953183',
  email: 'sujalsule31@gmail.com',
  emailHref: 'mailto:sujalsule31@gmail.com',
  pdfPath: '/Sujal_Sule_Resume.pdf',
  pdfFileName: 'Sujal_Sule_Resume.pdf',
  links: [
    {
      label: 'Portfolio',
      display: 'sujalsule.in',
      href: 'https://sujalsule.in/',
      external: true,
    },
    {
      label: 'GitHub',
      display: 'github.com/Sujal-Sule',
      href: 'https://github.com/Sujal-Sule/',
      external: true,
    },
    {
      label: 'LinkedIn',
      display: 'linkedin.com/in/sujal-sule',
      href: 'https://linkedin.com/in/sujal-sule',
      external: true,
    },
  ],
  objective:
    'CS Engineering student focused on full-stack development with React.js, Node.js, and MongoDB. Experienced in building, debugging, and deploying full-stack platforms with REST API integration through hackathons, an AI-driven crowd management project, and self-driven products, with strong collaboration and problem-solving skills developed through team-based hackathon builds.',
  education: [
    {
      degree: 'B.Tech in Computer Science Engineering',
      period: '2023 – 2027',
      institution: 'Sushila Devi Bansal College of Technology, Indore',
      score: 'CGPA: 7.76',
    },
    {
      degree: 'Class 12th – Shri Sai Academy',
      period: '2022 – 2023',
      institution: 'Shri Sai Academy',
      score: '64% (2022 – 2023)',
    },
    {
      degree: 'Class 10th – Shri Sai Academy',
      period: '2020 – 2021',
      institution: 'Shri Sai Academy',
      score: '84% (2020 – 2021)',
    },
  ],
  skills: [
    {
      category: 'Frontend',
      items: [
        'React.js',
        'Next.js',
        'HTML',
        'CSS',
        'JavaScript',
        'Bootstrap',
        'Responsive UI Development',
      ],
    },
    {
      category: 'Backend',
      items: ['Node.js', 'Express.js', 'FastAPI', 'REST API Design & Integration'],
    },
    {
      category: 'Database',
      items: ['MongoDB', 'MySQL'],
    },
    {
      category: 'Languages',
      items: ['JavaScript', 'Python', 'C', 'C++'],
    },
    {
      category: 'AI/ML Exposure',
      items: [
        'TensorFlow',
        'PyTorch',
        'Generative AI',
        'NumPy',
        'Pandas (applied in crowd-detection system and data-sorting hackathon tasks)',
      ],
    },
    {
      category: 'Tools & Practices',
      items: [
        'Git',
        'GitHub',
        'Debugging & Troubleshooting',
        'Vercel',
        'Render',
        'Firebase',
        'AWS S3',
        'Deployment Workflows',
      ],
    },
  ],
  experience: [
    {
      role: 'Virtual Intern – ServiceNow',
      period: 'Jun 2026 – Aug 2026',
      organization: 'ServiceNow Virtual Internship Program (AICTE – SmartBridge)',
      highlights: [
        'ServiceNow University Virtual Internship (FY26 Cohort 5), offered by ServiceNow in collaboration with AICTE and delivered by SmartBridge.',
        'Completed an 8-week industry-oriented learning program focused on ServiceNow technologies, hands-on platform training, enterprise workflow automation, and exposure to Agentic AI and AI-powered workflows, with expert mentorship.',
      ],
    },
    {
      role: 'Vice President – Software Incubation Center (SIC)',
      period: 'Jul 2025 – Jun 2026',
      organization: 'Software Incubation Center (SIC)',
      highlights: [
        'Lead technical sessions and coding activities, collaborating with student developers on practical full-stack projects.',
        'Mentor students through hackathons, code reviews, and project debugging, strengthening communication and team collaboration skills.',
      ],
    },
  ],
  projects: [
    {
      title: 'SafeFlow',
      subtitle: 'Smart City Crowd Management System',
      liveUrl: 'https://safeflow.teamcodezilla.in/',
      liveDisplay: 'safeflow.teamcodezilla.in',
      bullets: [
        'Built a crowd detection and alert system using TensorFlow, PyTorch, and Generative AI for real-time video analysis, with tripwire-based detection and automated Telegram/Email alerts.',
        'Integrated Leaflet + OpenStreetMap for live map visualization and lockdown marking; tested and troubleshot detection accuracy across multiple camera feeds.',
      ],
    },
    {
      title: 'Skill Swap Platform',
      subtitle: 'Peer-to-Peer Learning Platform',
      liveUrl: 'https://skillswap.sujalsule.in/',
      liveDisplay: 'skillswap.sujalsule.in',
      bullets: [
        'Built a peer-to-peer learning platform using React.js, FastAPI, and MongoDB with authentication, REST API integration, and skill-based matching.',
      ],
    },
    {
      title: 'SafePulse',
      subtitle: 'Women Safety Platform',
      liveUrl: 'https://safepulse.teamcodezilla.in/',
      liveDisplay: 'safepulse.teamcodezilla.in',
      bullets: [
        'Developed a safety platform with live tracking, SOS alerts, emergency contact integration, and safe-route navigation.',
      ],
    },
    {
      title: 'EchoBook',
      subtitle: 'Memory Sharing Platform',
      liveUrl: 'https://echobook.sujalsule.in/',
      liveDisplay: 'echobook.sujalsule.in',
      bullets: [
        'Created a content-sharing platform with real-time post management, responsive frontend architecture, and clean, maintainable code.',
      ],
    },
  ],
  hackathonsAndAchievements: [
    'Glitch the Grid — 2nd Runner Up | Project Morpheus (SIT Lonavala) — Finalist | Odoo Hackathon 2025 — Top 200 (Finalist)',
    'Also competed in: UIDAI Hackathon, BGI Hackathon (Web3 & Blockchain), Gemini Live Agent Challenge, HACKATRON (IIITM Gwalior)',
  ],
  extraCurricular: [
    'Active contributor to technical communities, GDG Indore, and student development initiatives; regularly explore MERN stack, AI tools, and modern dev workflows.',
    'GeeksforGeeks – 160 Days of Problem Solving',
  ],
};
