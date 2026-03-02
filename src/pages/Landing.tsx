import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Camera, Music, Sparkles, Lock, ArrowRight } from "lucide-react";

const features = [
  {
    icon: Camera,
    title: "Capture Moments",
    description: "Upload photos & videos from your escapes together",
  },
  {
    icon: Music,
    title: "Add Soundtracks",
    description: "Connect Spotify and set the vibe for every memory",
  },
  {
    icon: Sparkles,
    title: "Wrapped Reels",
    description: "Auto-generated quarterly & yearly highlight reels",
  },
  {
    icon: Lock,
    title: "Just You Two",
    description: "Private, invite-only space for your memories",
  },
];

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background grain overflow-hidden">
      {/* Hero */}
      <section className="relative flex flex-col items-center justify-center min-h-screen px-6 py-20">
        {/* Ambient glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-glow/5 blur-[120px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center max-w-lg relative z-10"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm text-muted-foreground font-body">For two. Always.</span>
          </motion.div>

          <h1 className="text-5xl sm:text-7xl font-display font-bold tracking-tight mb-4">
            <span className="text-gradient">Mal</span>
            <span className="text-foreground">Jay</span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground font-body leading-relaxed mb-10">
            Your private escape capsule.
            <br />
            Save moments. Add soundtracks. Relive magic.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/login")}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-warm text-primary-foreground font-display font-semibold text-lg shadow-glow transition-all"
            >
              Start Escaping
              <ArrowRight className="w-5 h-5" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/login")}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl glass text-foreground font-display font-medium text-lg transition-all hover:border-primary/30"
            >
              Sign In
            </motion.button>
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-10 flex flex-col items-center gap-2"
        >
          <span className="text-xs text-muted-foreground font-body">Scroll</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="w-5 h-8 rounded-full border-2 border-muted-foreground/30 flex items-start justify-center p-1"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
          </motion.div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-6 py-20 max-w-lg mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl font-display font-bold text-center mb-16"
        >
          Every escape, <span className="text-gradient">remembered</span>
        </motion.h2>

        <div className="grid gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="flex gap-4 p-5 rounded-2xl glass group hover:border-primary/20 transition-all"
            >
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-foreground mb-1">{feature.title}</h3>
                <p className="text-sm text-muted-foreground font-body">{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-md mx-auto p-8 rounded-3xl bg-gradient-card border border-border/50 shadow-soft"
        >
          <h3 className="text-2xl font-display font-bold mb-3">Ready to escape?</h3>
          <p className="text-muted-foreground font-body mb-6">
            Create your private space and start saving moments together.
          </p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/login")}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-warm text-primary-foreground font-display font-semibold shadow-glow"
          >
            Get Started
            <ArrowRight className="w-5 h-5" />
          </motion.button>
        </motion.div>

        <p className="mt-12 text-xs text-muted-foreground font-body">
          © 2026 MalJay. Made with love.
        </p>
      </section>
    </div>
  );
};

export default Landing;
