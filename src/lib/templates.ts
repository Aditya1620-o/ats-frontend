// Starter job descriptions for common fresher roles. Choosing one fills the job description form;
// saving it stores an ordinary copy the user owns, which they can edit like any pasted JD.
// "Required skills:" and "Preferred skills:" headings let the backend classifier weight each skill.

export interface RoleTemplate {
  id: string;
  title: string;
  text: string;
}

export const ROLE_TEMPLATES: RoleTemplate[] = [
  {
    id: "associate-software-engineer",
    title: "Associate Software Engineer",
    text: `You will join a product team to design, build, test and support software used by our customers, with guidance from senior engineers.

Required skills:
Good programming skills in Java.
Solid grounding in data structures and algorithms.
Object-oriented programming.
Working knowledge of SQL and relational databases (DBMS).
Using Git for version control.

Preferred skills:
Python or JavaScript.
Building REST APIs with Spring Boot.
HTML, CSS and React.
Unit testing with JUnit.
Docker and exposure to AWS.
Working in an Agile team.`,
  },
  {
    id: "java-backend",
    title: "Graduate Software Engineer – Java Backend",
    text: `We are hiring graduate engineers to build and maintain backend services for our customer platforms.

Required skills:
Strong knowledge of Java and object-oriented programming.
Experience building REST APIs with Spring Boot.
Working knowledge of SQL and relational databases (DBMS).
Writing unit tests with JUnit.
Using Git for version control.

Preferred skills:
MySQL or PostgreSQL.
Docker and basic Kubernetes.
Exposure to AWS or Microsoft Azure.
Familiarity with microservices, Apache Kafka or Redis.
CI/CD pipelines with Jenkins or GitHub Actions.`,
  },
  {
    id: "data-analyst",
    title: "Associate Data Analyst",
    text: `Join our analytics team to turn business data into clear reports and recommendations for stakeholders.

Required skills:
Strong SQL for querying and joining large datasets.
Python with Pandas and NumPy for data analysis.
Data visualization and dashboards in Power BI.
Good understanding of statistics and hypothesis testing.
Advanced Excel, including pivot tables and VLOOKUP.

Preferred skills:
Tableau.
Machine learning basics with Scikit-learn.
Experience with ETL or data pipelines.
Exposure to BigQuery, Snowflake or Databricks.
A/B testing in a product setting.`,
  },
  {
    id: "frontend",
    title: "Junior Frontend Developer",
    text: `You will build responsive, accessible user interfaces for our web products together with designers and backend engineers.

Required skills:
Strong knowledge of JavaScript, HTML and CSS.
Building single-page applications with React.
TypeScript in production code.
Responsive design and web accessibility (WCAG).
Using Git and working with REST APIs.

Preferred skills:
Next.js and Redux.
Tailwind or Sass.
Testing with Jest or Cypress.
Turning Figma designs into components.`,
  },
  {
    id: "cyber-analyst",
    title: "Cyber Security Analyst – Graduate",
    text: `Our cyber risk team helps clients detect, respond to and reduce security threats across networks, applications and cloud.

Required skills:
Solid grounding in networking (TCP/IP, DNS) and network security.
Understanding of firewalls, intrusion detection and the OWASP Top 10.
Hands-on vulnerability assessment and penetration testing with tools such as Nmap, Burp Suite and Wireshark.
Monitoring and triage in a SIEM such as Splunk.
Scripting in Python on Linux.

Preferred skills:
Microsoft Sentinel and Bash scripting.
Incident response and threat intelligence.
Identity and access management and Active Directory.
Cloud security on AWS.
Knowledge of ISO 27001, NIST CSF or GDPR.
Certifications such as CompTIA Security+ or CEH.`,
  },
  {
    id: "devops",
    title: "Associate DevOps Engineer",
    text: `Help our platform team automate builds, deployments and monitoring for services running in the cloud.

Required skills:
Linux administration and shell scripting.
Docker and Kubernetes.
CI/CD pipelines with Jenkins.
Infrastructure as code with Terraform.
Working knowledge of AWS.

Preferred skills:
GitHub Actions or GitLab CI.
Ansible for configuration management.
Monitoring with Prometheus and Grafana.
Python scripting.
Nginx and networking fundamentals.`,
  },
];
