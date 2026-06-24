'use client'

import Link from 'next/link'
import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight, Check, Shield, CreditCard, Wallet, Globe, Zap, TrendingUp, Lock,
  Menu, X, ChevronDown, Smartphone, BarChart3, Users, Plus, ArrowUpRight,
  ArrowDownLeft, Eye, EyeOff, DollarSign,
} from 'lucide-react'
import { ROUTES } from '@/lib/constants'

const container = { initial: {}, whileInView: { transition: { staggerChildren: 0.08 } }, viewport: { once: true } }
const ease = [0.25, 0.1, 0.25, 1] as const
const fadeUp = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.6, ease } } as const
const fadeIn = { initial: { opacity: 0 }, whileInView: { opacity: 1 }, viewport: { once: true }, transition: { duration: 0.6, ease } } as const
const scaleIn = { initial: { opacity: 0, scale: 0.95 }, whileInView: { opacity: 1, scale: 1 }, viewport: { once: true }, transition: { duration: 0.5, ease } } as const

function AnnouncementBar() {
  return (
    <div className="h-10 bg-gold/5 border-b border-gold/10 flex items-center justify-center text-sm px-4">
      <span className="text-white/60 text-center">
        Pay for ChatGPT, Netflix, Amazon, Facebook Ads and more using Mobile Money.
      </span>
      <Link href="#services" className="ml-2 text-gold hover:underline font-medium hidden sm:inline whitespace-nowrap">
        Learn More &rarr;
      </Link>
    </div>
  )
}

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const links = ['Services', 'How It Works', 'Pricing', 'Security', 'Support']

  return (
    <nav className="sticky top-0 z-50 bg-[#070B14]/80 backdrop-blur-2xl border-b border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-lg bg-gold flex items-center justify-center">
            <span className="text-black font-bold text-[11px] tracking-tight">M</span>
          </div>
          <span className="text-white font-semibold text-[15px] tracking-tight">MoMo Global</span>
        </Link>

        <div className="hidden lg:flex items-center gap-8">
          {links.map((item) => (
            <Link
              key={item}
              href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
              className="text-[13px] text-white/50 hover:text-white/90 transition-colors tracking-wide"
            >
              {item}
            </Link>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-3">
          <Link href={ROUTES.LOGIN} className="text-[13px] text-white/60 hover:text-white/90 px-3 py-2 transition-colors">
            Sign In
          </Link>
          <Link
            href={ROUTES.REGISTER}
            className="text-[13px] bg-gold text-black font-semibold px-5 py-2 rounded-lg hover:bg-gold/90 transition-all tracking-wide"
          >
            Create Free Account
          </Link>
        </div>

        <button className="lg:hidden text-white/60 hover:text-white" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="lg:hidden border-t border-white/[0.04] bg-[#070B14] px-6 py-5 space-y-3">
          {links.map((item) => (
            <Link key={item} href={`#${item.toLowerCase().replace(/\s+/g, '-')}`} className="block text-sm text-white/50 hover:text-white py-1">{item}</Link>
          ))}
          <hr className="border-white/[0.04]" />
          <Link href={ROUTES.LOGIN} className="block text-sm text-white/60 py-1">Sign In</Link>
          <Link href={ROUTES.REGISTER} className="block text-sm bg-gold text-black font-semibold px-5 py-2.5 rounded-lg text-center">Create Free Account</Link>
        </motion.div>
      )}
    </nav>
  )
}

const chartData = [30, 45, 38, 52, 48, 60, 55, 62, 70, 65, 58, 72]

function HeroDashboard() {
  const [showBalance, setShowBalance] = useState(true)

  return (
    <div className="relative">
      <div className="absolute -inset-4 bg-gold/5 rounded-3xl blur-2xl" />
      <div className="relative bg-[#0D1321] border border-white/[0.06] rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-gold/30 to-gold/5 border border-gold/20 flex items-center justify-center">
                <Wallet className="h-4 w-4 text-gold" />
              </div>
              <div>
                <div className="text-[11px] text-white/40 uppercase tracking-widest">Wallet Balance</div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-white tracking-tight">
                    {showBalance ? 'GH\u20B512,450.00' : '********'}
                  </span>
                  <button onClick={() => setShowBalance(!showBalance)} className="text-white/20 hover:text-white/50 transition-colors">
                    {showBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live
            </div>
          </div>

          <div className="h-px bg-white/[0.04]" />

          <div>
            <div className="text-[11px] text-white/40 uppercase tracking-widest mb-3">Virtual Cards</div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { name: 'Visa Premium', balance: '$500', used: 'ChatGPT, Netflix' },
                { name: 'Visa Standard', balance: '$200', used: 'Amazon, Spotify' },
              ].map((card) => (
                <div key={card.name} className="bg-[#111827] border border-white/[0.04] rounded-xl p-3 hover:border-gold/20 transition-colors group cursor-default">
                  <div className="flex items-center justify-between mb-1.5">
                    <CreditCard className="h-3.5 w-3.5 text-gold/60" />
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="text-white text-[13px] font-medium">{card.name}</div>
                  <div className="text-white/40 text-[11px]">{card.balance} &middot; {card.used}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="h-px bg-white/[0.04]" />

          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] text-white/40 uppercase tracking-widest">Recent Transactions</span>
              <span className="text-[11px] text-gold">View all</span>
            </div>
            <div className="space-y-2">
              {[
                { name: 'ChatGPT Plus', amount: '-$20.00', time: '2 min ago', type: 'debit' },
                { name: 'Netflix', amount: '-$15.49', time: '1 hour ago', type: 'debit' },
                { name: 'Mobile Money Deposit', amount: '+$500.00', time: '3 hours ago', type: 'credit' },
                { name: 'Spotify Premium', amount: '-$9.99', time: 'Yesterday', type: 'debit' },
              ].map((tx) => (
                <div key={tx.name} className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-2.5">
                    <div className={`h-6 w-6 rounded-full flex items-center justify-center ${tx.type === 'credit' ? 'bg-emerald-500/10' : 'bg-white/5'}`}>
                      {tx.type === 'credit'
                        ? <ArrowDownLeft className="h-3 w-3 text-emerald-400" />
                        : <ArrowUpRight className="h-3 w-3 text-white/40" />
                      }
                    </div>
                    <div>
                      <div className="text-white text-[13px]">{tx.name}</div>
                      <div className="text-white/30 text-[11px]">{tx.time}</div>
                    </div>
                  </div>
                  <span className={`text-[13px] font-medium ${tx.type === 'credit' ? 'text-emerald-400' : 'text-white/80'}`}>{tx.amount}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="h-px bg-white/[0.04]" />

          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] text-white/40 uppercase tracking-widest">Monthly Spending</span>
              <span className="text-[11px] text-white/30">Jan &ndash; Dec</span>
            </div>
            <div className="flex items-end gap-[3px] h-16">
              {chartData.map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                  <motion.div
                    initial={{ height: 0 }}
                    whileInView={{ height: `${h}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.03, ease: [0.25, 0.1, 0.25, 1] }}
                    className="w-full rounded-sm bg-gradient-to-t from-gold/40 to-gold/20 hover:from-gold/60 hover:to-gold/40 transition-all cursor-default relative"
                  >
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-white/40 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      GH\u20B5{h * 12}
                    </div>
                  </motion.div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.04] px-5 sm:px-6 py-3 flex items-center justify-between bg-white/[0.02]">
          <div className="text-xs text-white/30">Powered by <span className="text-white/50">Visa</span></div>
          <Link href={ROUTES.REGISTER} className="text-xs bg-gold text-black font-semibold px-4 py-1.5 rounded-lg hover:bg-gold/90 transition-all">
            Create Your Card
          </Link>
        </div>
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden pt-16 sm:pt-20 pb-20 sm:pb-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-gold/[0.03] via-transparent to-transparent pointer-events-none" />
      <div className="max-w-[1400px] mx-auto px-6 relative">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <motion.div {...fadeUp}>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-gold/5 border border-gold/10 text-gold text-[11px] mb-8 tracking-widest uppercase">
              Ghana&rsquo;s Premier Fintech Platform
            </div>
            <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] font-bold text-white tracking-[-0.03em] leading-[0.95]">
              Pay Anywhere Online
              <br />
              <span className="text-gold">With Mobile Money</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/40 max-w-md leading-relaxed tracking-wide">
              Create secure virtual Visa cards in seconds and pay for ChatGPT, Netflix, Amazon, Facebook Ads, and thousands of online services using MTN MoMo, Telecel Cash, or AirtelTigo Money.
            </p>
            <div className="mt-10 flex items-center gap-4">
              <Link
                href={ROUTES.REGISTER}
                className="bg-gold text-black font-semibold px-6 py-3 rounded-xl hover:bg-gold/90 transition-all text-[15px] inline-flex items-center gap-2 shadow-lg shadow-gold/10"
              >
                Get Started Free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#services"
                className="border border-white/10 text-white/60 font-medium px-6 py-3 rounded-xl hover:bg-white/[0.03] hover:text-white/80 transition-all text-[15px]"
              >
                Explore Services
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-6 text-[13px] text-white/30">
              <div className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                No bank account
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Instant cards
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Works globally
              </div>
            </div>
          </motion.div>

          <motion.div {...scaleIn}>
            <HeroDashboard />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

const services = ['ChatGPT', 'Netflix', 'Spotify', 'Amazon', 'Facebook Ads', 'Google Ads', 'TikTok Ads', 'Canva', 'Steam', 'PlayStation', 'Apple', 'Microsoft']

function TrustedServices() {
  return (
    <section id="services" className="border-t border-white/[0.04] py-16 sm:py-20">
      <div className="max-w-[1400px] mx-auto px-6">
        <motion.div {...fadeIn} className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Pay for the services you already use
          </h2>
          <p className="mt-3 text-white/40 text-sm max-w-lg mx-auto">
            Your virtual card works everywhere Visa is accepted
          </p>
        </motion.div>
        <motion.div {...container} className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {services.map((name, i) => (
            <motion.div
              key={name}
              variants={{
                initial: { opacity: 0, y: 12 },
                whileInView: { opacity: 1, y: 0, transition: { delay: i * 0.03 } },
              }}
              className="bg-[#0D1321] border border-white/[0.04] rounded-xl py-4 px-3 text-center hover:border-gold/20 hover:bg-[#111827] transition-all cursor-default group"
            >
              <div className="text-xs text-white/40 group-hover:text-white/70 transition-colors font-medium tracking-wide">{name}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

const steps = [
  { icon: Smartphone, title: 'Deposit Mobile Money', desc: 'Add funds from MTN MoMo, Telecel Cash, or AirtelTigo Money. Instant confirmation, no waiting.', gradient: 'from-amber-500/20 to-amber-500/5' },
  { icon: CreditCard, title: 'Create a Virtual Card', desc: 'Generate a virtual Visa card in under 60 seconds. Set your spending limits and controls.', gradient: 'from-gold/20 to-gold/5' },
  { icon: Globe, title: 'Pay Anywhere Online', desc: 'Use your card on ChatGPT, Netflix, Amazon, and thousands of global online services.', gradient: 'from-emerald-500/20 to-emerald-500/5' },
]

function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 sm:py-28 border-t border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6">
        <motion.div {...fadeIn} className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">How it works</h2>
          <p className="mt-3 text-white/40 text-sm">Three steps to start paying online with Mobile Money</p>
        </motion.div>
        <motion.div {...container} className="grid md:grid-cols-3 gap-5">
          {steps.map((step, i) => {
            const Icon = step.icon
            return (
              <motion.div key={step.title} variants={fadeUp} className="group relative bg-[#0D1321] border border-white/[0.04] rounded-2xl p-8 hover:border-gold/20 hover:bg-[#111827] transition-all">
                <div className="text-5xl text-white/[0.03] font-bold absolute top-4 right-6 select-none">0{i + 1}</div>
                <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${step.gradient} flex items-center justify-center mb-5`}>
                  <Icon className="h-5 w-5 text-gold" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2 tracking-tight">{step.title}</h3>
                <p className="text-white/40 text-sm leading-relaxed">{step.desc}</p>
              </motion.div>
            )
          })}
        </motion.div>
        <div className="flex items-center justify-center gap-2 mt-8">
          {['MTN MoMo', 'Telecel Cash', 'AirtelTigo Money'].map((p) => (
            <span key={p} className="text-[11px] bg-white/[0.03] text-white/40 px-3 py-1.5 rounded-full border border-white/[0.04] tracking-wide">{p}</span>
          ))}
        </div>
      </div>
    </section>
  )
}

function LiveActivity() {
  const activities = [
    { name: 'Ama', action: 'created a $25 card', time: '2 minutes ago' },
    { name: 'Kwame', action: 'paid for Netflix', time: '5 minutes ago' },
    { name: 'Kojo', action: 'topped up a card', time: '12 minutes ago' },
    { name: 'Esi', action: 'created a $50 card', time: '18 minutes ago' },
    { name: 'Yaw', action: 'paid for Spotify', time: '25 minutes ago' },
  ]
  return (
    <section className="py-16 sm:py-20 border-t border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6">
        <motion.div {...fadeIn} className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Live Activity</h2>
          <p className="mt-2 text-white/40 text-sm">Real-time payments across Ghana</p>
        </motion.div>
        <motion.div {...container} className="max-w-md mx-auto space-y-2.5">
          {activities.map((a, i) => (
            <motion.div key={i} variants={fadeUp} className="flex items-center gap-3 bg-[#0D1321] border border-white/[0.04] rounded-xl px-4 py-3 hover:border-white/[0.08] transition-colors">
              <div className="h-2 w-2 rounded-full bg-emerald-400/70 shrink-0" />
              <span className="text-sm text-white/60"><strong className="text-white/90 font-medium">{a.name}</strong>{' '}{a.action}</span>
              <span className="text-[11px] text-white/20 ml-auto whitespace-nowrap">{a.time}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

const benefits = [
  { icon: Smartphone, title: 'No Bank Account Needed', desc: 'Use Mobile Money only. No paperwork, no credit checks, no delays.' },
  { icon: Zap, title: 'Instant Card Creation', desc: 'Get a virtual Visa card in under 60 seconds. Ready to use immediately.' },
  { icon: Globe, title: 'Works Worldwide', desc: 'Pay on thousands of websites globally. Accepted everywhere Visa is.' },
  { icon: Lock, title: 'Secure Spending', desc: 'Freeze and unfreeze cards instantly. Real-time fraud monitoring included.' },
  { icon: BarChart3, title: 'Track Every Payment', desc: 'See every transaction in real-time with detailed spending analytics.' },
  { icon: Users, title: 'Built For Ghana', desc: 'Designed specifically for Ghanaian users and Mobile Money ecosystems.' },
]

function WhyChooseUs() {
  return (
    <section id="why-us" className="py-20 sm:py-28 border-t border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6">
        <motion.div {...fadeIn} className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Why people choose us</h2>
        </motion.div>
        <motion.div {...container} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {benefits.map((b, i) => {
            const Icon = b.icon
            return (
              <motion.div
                key={b.title}
                variants={fadeUp}
                className="group bg-[#0D1321] border border-white/[0.04] rounded-2xl p-6 hover:border-gold/20 hover:bg-[#111827] transition-all cursor-default"
              >
                <div className="h-10 w-10 rounded-xl bg-gold/[0.06] flex items-center justify-center mb-4 group-hover:bg-gold/[0.1] transition-colors">
                  <Icon className="h-5 w-5 text-gold" />
                </div>
                <h3 className="text-white font-semibold text-[15px] mb-1.5 tracking-tight">{b.title}</h3>
                <p className="text-white/40 text-sm leading-relaxed">{b.desc}</p>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}

const servicesList = ['ChatGPT Plus', 'Netflix Standard', 'Spotify Premium', 'Amazon Prime', 'Canva Pro', 'Google One']
const calcRates: Record<string, { usd: number; fee: number }> = {
  'ChatGPT Plus': { usd: 20, fee: 12 },
  'Netflix Standard': { usd: 15.49, fee: 10 },
  'Spotify Premium': { usd: 9.99, fee: 8 },
  'Amazon Prime': { usd: 14.99, fee: 10 },
  'Canva Pro': { usd: 12.99, fee: 8 },
  'Google One': { usd: 1.99, fee: 5 },
}

function PaymentCalculator() {
  const [selected, setSelected] = useState(servicesList[0])
  const rate = calcRates[selected]
  const exchangeRate = 16

  return (
    <section id="pricing" className="py-20 sm:py-28 border-t border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6">
        <motion.div {...fadeIn} className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">See how much you&rsquo;ll need</h2>
        </motion.div>
        <motion.div {...scaleIn} className="max-w-sm mx-auto">
          <div className="bg-[#0D1321] border border-white/[0.04] rounded-2xl p-6">
            <label className="text-[11px] text-white/40 uppercase tracking-widest mb-3 block">Service</label>
            <div className="relative mb-6">
              <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
                className="w-full bg-[#111827] border border-white/[0.06] rounded-xl px-4 py-3 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:border-gold/40 transition-colors"
              >
                {servicesList.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/20 pointer-events-none" />
            </div>
            <div className="space-y-2.5">
              <div className="flex justify-between text-sm"><span className="text-white/40">Subscription Cost</span><span className="text-white font-medium">${rate.usd.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-white/40">Exchange Rate</span><span className="text-white font-medium">GH\u20B5{exchangeRate}/USD</span></div>
              <div className="flex justify-between text-sm"><span className="text-white/40">Platform Fee</span><span className="text-white font-medium">GH\u20B5{rate.fee.toFixed(2)}</span></div>
              <div className="pt-3 mt-3 border-t border-white/[0.04] flex justify-between">
                <span className="text-white font-semibold text-sm">Total</span>
                <span className="text-gold font-bold text-xl tracking-tight">GH\u20B5{(rate.usd * exchangeRate + rate.fee).toFixed(0)}</span>
              </div>
            </div>
            <Link
              href={ROUTES.REGISTER}
              className="mt-5 w-full bg-gold text-black font-semibold py-2.5 rounded-xl hover:bg-gold/90 transition-all text-sm flex items-center justify-center gap-2"
            >
              Create Card <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function Security() {
  const points = ['Encrypted Transactions', 'Device Verification', 'Two-Factor Authentication', 'Freeze Cards Anytime', 'Fraud Monitoring']
  return (
    <section id="security" className="py-20 sm:py-28 border-t border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <motion.div {...fadeUp}>
            <div className="h-16 w-16 rounded-2xl bg-gold/[0.06] border border-gold/10 flex items-center justify-center mb-6">
              <Shield className="h-8 w-8 text-gold" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-4">Your money stays protected</h2>
            <ul className="space-y-3">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm text-white/60">
                  <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </motion.div>
          <motion.div {...scaleIn} className="bg-[#0D1321] border border-white/[0.04] rounded-2xl p-8">
            <div className="grid grid-cols-2 gap-3">
              {[
                { name: 'PCI DSS', desc: 'Level 1 Certified' },
                { name: 'ISO 27001', desc: 'Security Management' },
                { name: '256-bit', desc: 'Encryption at rest' },
                { name: 'SOC 2', desc: 'Type II Compliant' },
              ].map((badge) => (
                <div key={badge.name} className="bg-[#111827] border border-white/[0.04] rounded-xl py-5 px-4 text-center hover:border-white/[0.08] transition-colors">
                  <div className="text-white/90 font-semibold text-sm tracking-tight">{badge.name}</div>
                  <div className="text-white/30 text-[11px] mt-1">{badge.desc}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function Statistics() {
  return (
    <section className="py-16 sm:py-20 border-t border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6">
        <motion.div {...container} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { value: '50,000+', label: 'Active Users' },
            { value: 'GH\u20B510M+', label: 'Transactions Processed' },
            { value: '99.9%', label: 'Platform Uptime' },
            { value: '4.8\u2605', label: 'Average Rating' },
          ].map((s, i) => (
            <motion.div key={s.label} variants={fadeUp} className="bg-[#0D1321] border border-white/[0.04] rounded-2xl py-8 px-6 text-center hover:border-gold/20 hover:bg-[#111827] transition-all">
              <div className="text-3xl sm:text-4xl font-bold text-gold tracking-tight">{s.value}</div>
              <div className="text-sm text-white/40 mt-1.5">{s.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function FAQ() {
  const [open, setOpen] = useState<number | null>(null)
  const faqs = [
    { q: 'Can I use MTN MoMo?', a: 'Yes. MTN MoMo, Telecel Cash, and AirtelTigo Money are all fully supported for deposits and payments.' },
    { q: 'Do I need a bank account?', a: 'No. You only need a Mobile Money wallet. No bank account, credit card, or credit check required.' },
    { q: 'How long does card creation take?', a: 'Cards are created in under 60 seconds. Once funded, your card is ready to use immediately.' },
    { q: 'Can I pay for ChatGPT?', a: 'Yes. ChatGPT, Netflix, Spotify, Amazon, and thousands of online services accept our virtual Visa cards.' },
    { q: 'What happens if my payment fails?', a: 'Failed payments are reversed instantly. Your funds are never lost. Our support team is available 24/7.' },
    { q: 'Can I freeze my card?', a: 'Yes. You can freeze and unfreeze any card instantly from your dashboard. Lost a card? Freeze it in one click.' },
  ]
  return (
    <section className="py-20 sm:py-28 border-t border-white/[0.04]">
      <div className="max-w-[1400px] mx-auto px-6">
        <motion.div {...fadeIn} className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Frequently asked questions</h2>
        </motion.div>
        <motion.div {...container} className="max-w-2xl mx-auto space-y-1.5">
          {faqs.map((faq, i) => (
            <motion.div key={i} variants={fadeUp} className="bg-[#0D1321] border border-white/[0.04] rounded-xl overflow-hidden">
              <button onClick={() => setOpen(open === i ? null : i)} className="w-full flex items-center justify-between px-5 py-4 text-left">
                <span className="text-white/80 font-medium text-sm hover:text-white transition-colors">{faq.q}</span>
                <ChevronDown className={`h-3.5 w-3.5 text-white/20 transition-transform duration-200 ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="px-5 pb-4 text-sm text-white/40 leading-relaxed">
                  {faq.a}
                </motion.div>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function FinalCTA() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-32 border-t border-white/[0.04]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gold/[0.04] via-transparent to-transparent pointer-events-none" />
      <div className="max-w-[1400px] mx-auto px-6 text-center relative">
        <motion.div {...fadeUp}>
          <div className="h-14 w-14 rounded-2xl bg-gold/[0.06] border border-gold/10 flex items-center justify-center mx-auto mb-8">
            <Globe className="h-7 w-7 text-gold" />
          </div>
          <h2 className="text-[clamp(2rem,4vw,3.5rem)] font-bold text-white tracking-[-0.02em] leading-[1.05]">
            Start Paying Online
            <br />
            <span className="text-gold">In Minutes</span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-white/40 max-w-md mx-auto">
            Join thousands of Ghanaians using Mobile Money to pay for global services.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link
              href={ROUTES.REGISTER}
              className="bg-gold text-black font-semibold px-7 py-3.5 rounded-xl hover:bg-gold/90 transition-all text-[15px] inline-flex items-center gap-2 shadow-xl shadow-gold/10"
            >
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#services"
              className="border border-white/10 text-white/60 font-medium px-7 py-3.5 rounded-xl hover:bg-white/[0.03] hover:text-white/80 transition-all text-[15px]"
            >
              Explore Services
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function Footer() {
  const columns = [
    { title: 'Product', links: ['Virtual Cards', 'Wallet', 'Services'] },
    { title: 'Company', links: ['About', 'Careers', 'Contact'] },
    { title: 'Resources', links: ['Help Center', 'Blog', 'Security'] },
    { title: 'Legal', links: ['Privacy Policy', 'Terms of Service', 'Cookie Policy'] },
  ]
  return (
    <footer className="border-t border-white/[0.04] py-12 sm:py-16">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-white/60 font-semibold text-[11px] uppercase tracking-widest mb-4">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link}><Link href="#" className="text-sm text-white/30 hover:text-white/60 transition-colors">{link}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 pt-8 border-t border-white/[0.04] flex items-center justify-between text-sm text-white/20">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-gold flex items-center justify-center">
              <span className="text-black font-bold text-[9px]">M</span>
            </div>
            <span className="text-white/30">MoMo Global</span>
          </div>
          <p className="text-xs">&copy; {new Date().getFullYear()} MoMo Global. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070B14] text-white antialiased selection:bg-gold/30 selection:text-black">
      <AnnouncementBar />
      <Navbar />
      <main>
        <Hero />
        <TrustedServices />
        <HowItWorks />
        <LiveActivity />
        <WhyChooseUs />
        <PaymentCalculator />
        <Security />
        <Statistics />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}
