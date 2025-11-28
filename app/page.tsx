'use client'
export const dynamic = 'force-dynamic';

import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Clock, Shield, Smartphone, Zap, ArrowRight, CheckCircle,
  Users, TrendingUp, Globe, BarChart3, Star, MessageSquare,
  Sparkles, Target, Award, Workflow, Bell
} from 'lucide-react'
import './globals.css';

export default function HomePage() {
  const router = useRouter()

  const stats = [
    { number: '50K+', label: 'Active Users', icon: <Users className="w-5 h-5" /> },
    { number: '99.9%', label: 'Uptime SLA', icon: <Target className="w-5 h-5" /> },
    { number: '2M+', label: 'Tokens Processed', icon: <BarChart3 className="w-5 h-5" /> },
    { number: '4.9/5', label: 'User Rating', icon: <Star className="w-5 h-5" /> },
  ]

  const features = [
    {
      icon: <Clock className="w-6 h-6" />,
      title: 'Real-Time Queue Intelligence',
      description: 'AI-powered queue predictions with live position tracking and smart wait-time estimation',
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      icon: <Smartphone className="w-6 h-6" />,
      title: 'Seamless Mobile Experience',
      description: 'Native mobile optimization with offline capabilities and push notification alerts',
      gradient: 'from-purple-500 to-pink-500'
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Enterprise-Grade Security',
      description: 'Multi-factor authentication, end-to-end encryption, and SOC 2 compliance',
      gradient: 'from-green-500 to-emerald-500'
    },
    {
      icon: <Workflow className="w-6 h-6" />,
      title: 'Smart Automation',
      description: 'Automated queue management with geofencing and presence verification',
      gradient: 'from-orange-500 to-red-500'
    },
    {
      icon: <Globe className="w-6 h-6" />,
      title: 'Multi-Location Support',
      description: 'Manage unlimited services across multiple locations from one dashboard',
      gradient: 'from-indigo-500 to-purple-500'
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: 'Advanced Analytics',
      description: 'Deep insights into customer behavior, peak hours, and service efficiency',
      gradient: 'from-pink-500 to-rose-500'
    },
  ]

  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'Operations Director, HealthCare Plus',
      image: '👩‍💼',
      quote: 'Reduced our average wait time by 65%. Our patients love the transparency and convenience.',
      rating: 5
    },
    {
      name: 'Michael Chen',
      role: 'CTO, CityBank Services',
      image: '👨‍💻',
      quote: 'The analytics dashboard helped us optimize staffing and improve customer satisfaction by 40%.',
      rating: 5
    },
    {
      name: 'Emily Rodriguez',
      role: 'Service Manager, Gov. Services',
      image: '👩‍💼',
      quote: 'Handling 500+ daily visitors is now seamless. The system practically runs itself.',
      rating: 5
    },
  ]

  const useCases = [
    { name: 'Healthcare', count: '12K+ clinics' },
    { name: 'Government', count: '5K+ offices' },
    { name: 'Banking', count: '8K+ branches' },
    { name: 'Retail', count: '15K+ stores' },
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        {/* SUPER VISIBLE Premium Background Elements */}
        <div className="absolute inset-0 -z-10">
          {/* Sophisticated Grid Pattern */}
          <div className="absolute inset-0 bg-grid-slate-200 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.5))]"></div>

          {/* VIBRANT Gradient Mesh Overlays */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_800px_600px_at_top_right,_var(--tw-gradient-stops))] from-blue-300/70 via-blue-200/40 to-transparent"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_800px_600px_at_bottom_left,_var(--tw-gradient-stops))] from-purple-300/70 via-purple-200/40 to-transparent"></div>

          {/* THICK Geometric Accent Lines */}
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-transparent via-blue-500/80 to-transparent shadow-lg"></div>
          <div className="absolute bottom-0 left-0 w-full h-2 bg-gradient-to-r from-transparent via-purple-500/80 to-transparent shadow-lg"></div>

          {/* HUGE Floating Glassmorphism Circles */}
          <div className="absolute top-10 right-5 w-[500px] h-[500px] bg-gradient-to-br from-blue-400/50 to-cyan-400/30 backdrop-blur-xl rounded-full border-4 border-blue-400/60 shadow-2xl animate-float"></div>
          <div className="absolute bottom-10 left-5 w-[450px] h-[450px] bg-gradient-to-br from-purple-400/50 to-pink-400/30 backdrop-blur-xl rounded-full border-4 border-purple-400/60 shadow-2xl animate-float animation-delay-2000"></div>

          {/* LARGE Decorative Circles */}
          <div className="absolute top-1/3 left-1/5 w-64 h-64 bg-gradient-to-br from-indigo-400/60 to-blue-400/40 rounded-full blur-2xl"></div>
          <div className="absolute bottom-1/3 right-1/5 w-72 h-72 bg-gradient-to-br from-pink-400/60 to-purple-400/40 rounded-full blur-2xl"></div>

          {/* STRONG Glow Effects */}
          <div className="absolute top-1/4 right-1/4 w-[600px] h-[600px] bg-gradient-to-br from-blue-500/40 to-cyan-500/30 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 left-1/4 w-[600px] h-[600px] bg-gradient-to-br from-purple-500/40 to-pink-500/30 rounded-full blur-3xl"></div>

          {/* VISIBLE Geometric Shapes */}
          <div className="absolute top-40 left-20 w-40 h-40 border-4 border-blue-400/50 rounded-2xl rotate-12 backdrop-blur-sm shadow-xl"></div>
          <div className="absolute bottom-40 right-20 w-48 h-48 border-4 border-purple-400/50 rounded-3xl -rotate-12 backdrop-blur-sm shadow-xl"></div>

          {/* BRIGHT Decorative Dots */}
          <div className="absolute top-32 left-1/3 w-4 h-4 bg-blue-600/80 rounded-full animate-pulse shadow-xl shadow-blue-600/60"></div>
          <div className="absolute top-48 right-1/3 w-4 h-4 bg-purple-600/80 rounded-full animate-pulse animation-delay-1000 shadow-xl shadow-purple-600/60"></div>
          <div className="absolute bottom-32 left-1/4 w-4 h-4 bg-indigo-600/80 rounded-full animate-pulse animation-delay-2000 shadow-xl shadow-indigo-600/60"></div>
          <div className="absolute top-1/2 right-1/5 w-5 h-5 bg-cyan-600/80 rounded-full animate-pulse animation-delay-3000 shadow-xl shadow-cyan-600/60"></div>

          {/* STRONG Diagonal Light Rays */}
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-bl from-white/60 via-blue-100/30 to-transparent transform rotate-12"></div>
          <div className="absolute bottom-0 left-0 w-1/3 h-2/3 bg-gradient-to-tr from-purple-200/50 via-transparent to-transparent transform -rotate-6"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 md:pt-28 md:pb-32">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-5xl mx-auto"
          >
            {/* Trust Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full border border-blue-200 shadow-sm mb-8"
            >
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Trusted by 50,000+ organizations worldwide
              </span>
            </motion.div>

            {/* Main Headline */}
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-8 leading-tight">
              <span className="text-slate-900">Transform</span>
              <br />
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Queue Management
              </span>
            </h1>

            {/* Subheadline */}
            <p className="text-xl md:text-2xl text-slate-600 mb-12 max-w-3xl mx-auto leading-relaxed">
              Enterprise-grade digital queue solution that <span className="font-semibold text-slate-900">eliminates waiting</span>,
              <span className="font-semibold text-slate-900"> maximizes efficiency</span>, and delivers
              <span className="font-semibold text-slate-900"> exceptional customer experiences</span>
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push('/services')}
                className="group px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-lg font-bold rounded-2xl shadow-2xl hover:shadow-blue-500/50 transition-all flex items-center gap-2"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push('/services')}
                className="px-10 py-5 bg-white text-slate-900 text-lg font-bold rounded-2xl shadow-lg hover:shadow-xl border-2 border-slate-200 transition-all"
              >
                View Live Demo
              </motion.button>
            </div>

            {/* Stats Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto"
            >
              {stats.map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-slate-200 shadow-lg hover:shadow-xl transition-all"
                >
                  <div className="flex items-center justify-center gap-2 mb-2 text-blue-600">
                    {stat.icon}
                  </div>
                  <div className="text-3xl font-bold text-slate-900 mb-1">{stat.number}</div>
                  <div className="text-sm text-slate-600 font-medium">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          {/* Animated Gradient Orbs */}
          <div className="absolute top-0 left-0 w-full h-full -z-10 overflow-hidden">
            <div className="absolute top-0 -left-4 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
            <div className="absolute top-0 -right-4 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
            <div className="absolute -bottom-8 left-20 w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
          </div>
        </div>
      </div>

      {/* Social Proof / Trusted By Section */}
      <div className="bg-slate-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row items-center justify-between gap-8"
          >
            <p className="text-slate-400 text-sm font-semibold uppercase tracking-wider">
              Powering queue management for
            </p>
            <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12">
              {useCases.map((useCase, index) => (
                <div key={index} className="text-center">
                  <div className="text-white font-bold text-lg">{useCase.name}</div>
                  <div className="text-slate-400 text-sm">{useCase.count}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">
              Everything You Need to
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"> Scale Operations</span>
            </h2>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto">
              Built for enterprises, loved by customers. Our comprehensive platform delivers
              powerful features without the complexity.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                className="group relative bg-white rounded-3xl p-8 border-2 border-slate-100 hover:border-transparent hover:shadow-2xl transition-all duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-slate-50 to-white rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>

                <div className="relative">
                  <div className={`w-14 h-14 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg`}>
                    {feature.icon}
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 mb-3">
                    {feature.title}
                  </h3>

                  <p className="text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>

                  <div className="mt-4 flex items-center text-blue-600 font-semibold text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                    Learn more <ArrowRight className="w-4 h-4 ml-1" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="py-24 bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">
              Simple. Fast. Effective.
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Get started in minutes with our streamlined three-step process
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Select Service',
                description: 'Browse available services and choose what you need',
                icon: <Target className="w-8 h-8" />
              },
              {
                step: '02',
                title: 'Join Queue',
                description: 'Get your digital token instantly with real-time position',
                icon: <Smartphone className="w-8 h-8" />
              },
              {
                step: '03',
                title: 'Get Notified',
                description: 'Receive alerts when it\'s your turn - no physical waiting',
                icon: <Bell className="w-8 h-8" />
              },
            ].map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                className="relative"
              >
                <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-slate-100 hover:border-blue-200 transition-all">
                  <div className="text-6xl font-bold text-blue-100 mb-4">{step.step}</div>

                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg">
                    {step.icon}
                  </div>

                  <h3 className="text-2xl font-bold text-slate-900 mb-3">{step.title}</h3>
                  <p className="text-slate-600 leading-relaxed">{step.description}</p>
                </div>

                {index < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10">
                    <ArrowRight className="w-8 h-8 text-blue-300" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Trusted by Industry Leaders - Elite Enterprise Section */}
      <div className="relative py-32 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 bg-grid-white/[0.02] -z-10"></div>
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse animation-delay-2000"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 backdrop-blur-xl rounded-full border border-blue-500/20 mb-8"
            >
              <Award className="w-5 h-5 text-blue-400" />
              <span className="text-sm font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent uppercase tracking-wider">
                Enterprise Trust & Excellence
              </span>
            </motion.div>

            <h2 className="text-5xl md:text-7xl font-bold mb-8">
              <span className="bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent">
                Trusted by Industry Leaders
              </span>
            </h2>
            <p className="text-xl md:text-2xl text-slate-400 max-w-4xl mx-auto leading-relaxed">
              Join Fortune 500 companies and leading organizations worldwide who trust DQMS
              to deliver exceptional queue management experiences
            </p>
          </motion.div>

          {/* Trust Badges & Certifications */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-wrap items-center justify-center gap-8 mb-20"
          >
            {[
              { label: 'SOC 2 Type II', icon: <Shield className="w-6 h-6" /> },
              { label: 'ISO 27001', icon: <Award className="w-6 h-6" /> },
              { label: 'GDPR Compliant', icon: <CheckCircle className="w-6 h-6" /> },
              { label: 'HIPAA Ready', icon: <Shield className="w-6 h-6" /> },
              { label: '99.99% Uptime', icon: <TrendingUp className="w-6 h-6" /> },
            ].map((badge, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.05, y: -2 }}
                className="group relative"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur-xl opacity-0 group-hover:opacity-30 transition-opacity"></div>
                <div className="relative flex items-center gap-3 px-6 py-4 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 hover:border-white/20 transition-all">
                  <div className="text-blue-400 group-hover:text-blue-300 transition-colors">
                    {badge.icon}
                  </div>
                  <span className="text-sm font-bold text-white/90 group-hover:text-white transition-colors">
                    {badge.label}
                  </span>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Company Logos Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-24"
          >
            <p className="text-center text-slate-500 text-sm font-semibold uppercase tracking-wider mb-12">
              Powering Operations For
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {[
                { name: 'HealthCare Plus', industry: 'Healthcare', users: '50K+' },
                { name: 'CityBank Global', industry: 'Banking', users: '120K+' },
                { name: 'Gov Services', industry: 'Government', users: '200K+' },
                { name: 'MegaRetail Corp', industry: 'Retail', users: '85K+' },
                { name: 'TechMed Solutions', industry: 'Medical', users: '45K+' },
                { name: 'National Finance', industry: 'Finance', users: '95K+' },
              ].map((company, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.05, y: -4 }}
                  className="group relative"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10 hover:border-white/20 hover:bg-white/10 transition-all">
                    <div className="text-center">
                      <div className="text-white font-bold text-lg mb-1 group-hover:text-blue-300 transition-colors">
                        {company.name}
                      </div>
                      <div className="text-slate-500 text-xs mb-2">{company.industry}</div>
                      <div className="text-blue-400 text-sm font-semibold">{company.users} users</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Executive Testimonials */}
          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {[
              {
                name: 'Dr. Sarah Mitchell',
                role: 'Chief Operations Officer',
                company: 'HealthCare Plus Network',
                quote: 'DQMS transformed our patient experience completely. We reduced wait times by 73% and increased patient satisfaction scores to an all-time high. The ROI was evident within the first quarter.',
                rating: 5,
                metric: '73% reduction in wait times',
                gradient: 'from-blue-500 to-cyan-500'
              },
              {
                name: 'James Chen',
                role: 'Chief Technology Officer',
                company: 'CityBank Global Services',
                quote: 'The enterprise-grade security and scalability of DQMS gave us confidence to deploy across 500+ branches globally. The analytics platform is simply unmatched in the industry.',
                rating: 5,
                metric: '500+ branches deployed',
                gradient: 'from-purple-500 to-pink-500'
              },
              {
                name: 'Maria Rodriguez',
                role: 'Director of Digital Services',
                company: 'National Government Services',
                quote: 'Serving 200K+ citizens daily requires bulletproof reliability. DQMS delivered beyond expectations with 99.99% uptime and seamless integration with our existing systems.',
                rating: 5,
                metric: '200K+ daily users',
                gradient: 'from-green-500 to-emerald-500'
              },
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
                whileHover={{ y: -8 }}
                className="group relative"
              >
                {/* Glow Effect */}
                <div className={`absolute inset-0 bg-gradient-to-br ${testimonial.gradient} rounded-3xl blur-2xl opacity-0 group-hover:opacity-20 transition-opacity duration-500`}></div>

                {/* Card - White Background */}
                <div className="relative h-full bg-white rounded-3xl p-8 border-2 border-slate-200 hover:border-blue-300 hover:shadow-2xl transition-all duration-300">
                  {/* Rating Stars */}
                  <div className="flex gap-1 mb-6">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>

                  {/* Quote */}
                  <p className="text-slate-700 text-base leading-relaxed mb-8 italic">
                    "{testimonial.quote}"
                  </p>

                  {/* Metric Badge */}
                  <div className={`inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r ${testimonial.gradient} rounded-full mb-6`}>
                    <TrendingUp className="w-4 h-4 text-white" />
                    <span className="text-sm font-bold text-white">{testimonial.metric}</span>
                  </div>

                  {/* Author Info - No Emoji */}
                  <div className="pt-6 border-t border-slate-200">
                    <div className="font-bold text-slate-900 text-lg mb-1">{testimonial.name}</div>
                    <div className="text-blue-600 text-sm font-semibold mb-1">{testimonial.role}</div>
                    <div className="text-slate-500 text-xs">{testimonial.company}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Bottom Stats Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-3xl blur-2xl"></div>
            <div className="relative bg-white/5 backdrop-blur-2xl rounded-3xl p-8 border border-white/20">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                {[
                  { value: '50K+', label: 'Enterprise Clients', icon: <Users className="w-6 h-6" /> },
                  { value: '150+', label: 'Countries Worldwide', icon: <Globe className="w-6 h-6" /> },
                  { value: '99.99%', label: 'Platform Uptime', icon: <Shield className="w-6 h-6" /> },
                  { value: '24/7', label: 'Expert Support', icon: <MessageSquare className="w-6 h-6" /> },
                ].map((stat, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="group"
                  >
                    <div className="flex justify-center mb-3 text-blue-400 group-hover:text-blue-300 transition-colors">
                      {stat.icon}
                    </div>
                    <div className="text-4xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent mb-2">
                      {stat.value}
                    </div>
                    <div className="text-slate-400 text-sm font-medium">{stat.label}</div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Final CTA Section */}
      <div className="relative py-24 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.05] -z-10"></div>

        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full mb-8">
              <Award className="w-4 h-4 text-white" />
              <span className="text-sm font-semibold text-white">
                No credit card required • 14-day free trial
              </span>
            </div>

            <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Ready to Transform Your<br />Queue Experience?
            </h2>

            <p className="text-xl text-blue-100 mb-12 max-w-2xl mx-auto">
              Join thousands of organizations delivering exceptional service with DQMS
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push('/services')}
                className="group px-12 py-6 bg-white text-blue-600 text-lg font-bold rounded-2xl shadow-2xl hover:shadow-white/20 transition-all flex items-center gap-2"
              >
                Start Free Trial
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="px-12 py-6 bg-transparent text-white text-lg font-bold rounded-2xl border-2 border-white/30 backdrop-blur-sm hover:bg-white/10 transition-all"
              >
                Talk to Sales
              </motion.button>
            </div>

            <div className="mt-12 flex items-center justify-center gap-8 text-white/80">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                <span>Free Setup</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                <span>24/7 Support</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                <span>Cancel Anytime</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
