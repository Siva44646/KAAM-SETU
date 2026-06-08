"use client";

import Link from 'next/link';

export default function CoursePage({ params }) {
  // Simple mapping to give the page a bit of dynamic context based on the ID in the URL
  const courseDetails = {
    'plumbing': {
      title: 'Advanced Plumbing Course',
      description: 'Learn modern pipe fitting techniques and water pressure systems. Gain a verified "Expert Plumber" badge upon completion.',
      modules: ['Module 1: Pipe Materials', 'Module 2: Leak Diagnostics', 'Module 3: Advanced Fitting'],
    },
    'customer-service': {
      title: 'Customer Service 101',
      description: 'Improve your communication skills, learn how to manage client expectations, and increase your 5-star reviews on KaamSetu.',
      modules: ['Module 1: Active Listening', 'Module 2: Conflict Resolution', 'Module 3: Review Management'],
    }
  };

  const course = courseDetails[params.courseId] || {
    title: 'Course Content',
    description: 'This is a sample course module for KaamSetu upskilling.',
    modules: ['Module 1: Introduction', 'Module 2: Basics', 'Module 3: Advanced'],
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '40px 0' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', color: 'var(--secondary)' }}>{course.title}</h1>
        <Link href="/skills" className="btn btn-outline" style={{ padding: '8px 16px' }}>Back to Skill Center</Link>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
         <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>Course Overview</h2>
         <p className="text-muted" style={{ marginBottom: '1.5rem' }}>{course.description}</p>
         
         <div style={{ backgroundColor: 'var(--background)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--secondary)' }}>Curriculum</h3>
            <ul style={{ listStyleType: 'none', padding: 0 }}>
               {course.modules.map((module, idx) => (
                  <li key={idx} style={{ padding: '12px 0', borderBottom: idx !== course.modules.length - 1 ? '1px solid var(--border)' : 'none', color: 'var(--text-muted)' }}>
                     <span style={{ display: 'inline-block', width: '24px', height: '24px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', textAlign: 'center', borderRadius: '50%', marginRight: '10px', lineHeight: '24px', fontWeight: 'bold' }}>{idx + 1}</span>
                     {module}
                  </li>
               ))}
            </ul>
         </div>
      </div>

      <div className="text-center">
         <button className="btn btn-primary" onClick={() => alert("This is a prototype. Course video logic would begin here!")} style={{ padding: '16px 32px', fontSize: '1.1rem' }}>
            Start Video Lesson 1
         </button>
      </div>
    </div>
  );
}
