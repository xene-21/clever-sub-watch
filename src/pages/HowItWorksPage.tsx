import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { motion } from 'framer-motion';
import { ArrowRight, Search, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export default function HowItWorksPage() {
  const steps = [
    {
      icon: <ShieldCheck className="w-6 h-6 text-primary" />,
      title: "1. Securely Connect Your Bank",
      description: "Subpilot uses Quiltt, an open-banking infrastructure provider, to securely connect to over 10,000+ financial institutions. We use AES-256 encryption, have read-only access, and never store your banking credentials."
    },
    {
      icon: <Search className="w-6 h-6 text-primary" />,
      title: "2. We Analyze Your History",
      description: "Our proprietary Recurring Engine scans up to 24 months of your transaction history. It looks for patterns—identical amounts, consistent intervals, and known merchant IDs—to accurately identify all active subscriptions."
    },
    {
      icon: <Zap className="w-6 h-6 text-primary" />,
      title: "3. Take Back Control",
      description: "Instantly see every hidden charge on your customized dashboard. Use our AI insights to identify price hikes, spot duplicate services, and get one-click cancellation guides for unwanted subscriptions."
    }
  ];

  return (
    <div className="min-h-screen bg-background pt-24 sm:pt-32 pb-0 flex flex-col overflow-x-clip">
      <Navbar />
      
      <main className="flex-grow container mx-auto px-4 md:px-6 mb-20 sm:mb-32 max-w-4xl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14 sm:mb-20"
        >
          <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs sm:text-sm text-primary mb-5 sm:mb-6">
            <span className="flex h-2 w-2 rounded-full bg-primary mr-2 animate-pulse"></span>
            Seamless Integration
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-display font-bold tracking-tight mb-4 sm:mb-6 leading-[1.1]">
            How Subpilot Works
          </h1>
          <p className="text-base sm:text-xl text-muted-foreground max-w-2xl mx-auto">
            From connection to cancellation, see how we find your hidden subscriptions in under 60 seconds.
          </p>
        </motion.div>

        <div className="space-y-8 sm:space-y-12 relative before:absolute before:inset-0 before:left-[22px] sm:before:left-[32px] md:before:left-1/2 md:before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-white/10 before:to-transparent">
          {steps.map((step, index) => (
            <motion.div 
              key={index}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.2, duration: 0.5 }}
              className="relative flex items-start sm:items-center justify-between md:justify-normal md:odd:flex-row-reverse group"
            >
              <div className="flex items-center justify-center w-11 h-11 sm:w-16 sm:h-16 rounded-full border-4 border-background bg-card shadow-[0_0_0_1px_rgba(255,255,255,0.1)] shrink-0 md:order-1 md:group-odd:-ml-8 md:group-even:-mr-8 z-10 relative [&_svg]:w-5 [&_svg]:h-5 sm:[&_svg]:w-6 sm:[&_svg]:h-6">
                {step.icon}
              </div>
              
              <div className="flex-1 min-w-0 md:flex-initial md:w-[calc(50%-3rem)] p-4 sm:p-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] backdrop-blur-sm hover:border-white/15 transition-colors ml-3.5 sm:ml-4 md:ml-0">
                <h3 className="text-lg sm:text-2xl font-display font-bold tracking-tight mb-2 sm:mb-3 text-foreground">{step.title}</h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16 sm:mt-24 text-center"
        >
          <Link to="/signup" className="inline-block w-full sm:w-auto max-w-xs sm:max-w-none">
            <Button size="lg" className="w-full sm:w-auto h-12 px-8 text-base bg-primary text-primary-foreground hover:bg-primary/90 rounded-full group">
              Start finding subscriptions
              <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
