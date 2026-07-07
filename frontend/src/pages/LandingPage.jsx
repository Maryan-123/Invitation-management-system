import React from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import About from '../components/About';
import Features from '../components/Features';
import Contact from '../components/Contact';
import Footer from '../components/Footer';

const LandingPage = () => {
  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen font-sans selection:bg-zinc-200 selection:text-primary transition-colors duration-500">
      <Header />
      <main>
        <Hero />
        <About />
        <Features />
        <Contact />
      </main>
      <Footer />
    </div>
  );
};

export default LandingPage;
