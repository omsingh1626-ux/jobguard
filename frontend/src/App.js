import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ResumeCheck from './pages/ResumeCheck';
import ScamCheck from './pages/ScamCheck';
import Jobs from './pages/Jobs';
import PostJob from './pages/PostJob';
import Profile from './pages/Profile';
import About from './pages/About';
import Contact from './pages/Contact';
import Awareness from './pages/Awareness';
import Tips from './pages/Tips';
import Admin from './pages/Admin';
import RedirectHandler from './pages/RedirectHandler';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/resume-check" element={<ResumeCheck />} />
      <Route path="/scam-check" element={<ScamCheck />} />
      <Route path="/jobs" element={<Jobs />} />
      <Route path="/post-job" element={<PostJob />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/awareness" element={<Awareness />} />
      <Route path="/tips" element={<Tips />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/redirect" element={<RedirectHandler />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
