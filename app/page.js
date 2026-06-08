import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col justify-center items-center h-full animate-fade-in" style={{ backgroundColor: 'var(--background)', color: 'white', minHeight: '100vh', padding: '20px', textAlign: 'center' }}>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ width: '80px', height: '80px', backgroundColor: 'var(--surface)', border: '2px solid var(--primary)', borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', marginBottom: '20px', boxShadow: '0 0 30px rgba(255,193,7,0.2)' }}>
          📍
        </div>
        <h1 style={{ fontSize: '3.5rem', fontWeight: '800', letterSpacing: '-1px', marginBottom: '10px', color: 'var(--secondary)' }}>
          KaamSetu
        </h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)', maxWidth: '280px', margin: '0 auto', lineHeight: '1.5' }}>
          On-demand local services,<br/>delivered instantly.
        </p>
      </div>

      <div style={{ width: '100%', maxWidth: '320px', paddingBottom: '40px' }}>
        <Link href="/login" className="btn btn-primary w-full" style={{ padding: '16px', fontSize: '1.1rem', marginBottom: '16px', borderRadius: '30px' }}>
          Get Started
        </Link>
        <Link href="/signup" className="btn btn-outline w-full" style={{ padding: '16px', fontSize: '1.1rem', borderRadius: '30px', borderColor: 'var(--border)' }}>
          Create Account
        </Link>
      </div>
      
    </div>
  );
}
