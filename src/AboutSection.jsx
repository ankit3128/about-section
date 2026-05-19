import React, { useRef, useEffect, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValue, animate, useInView } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Float, Environment } from '@react-three/drei';
import { BookOpen, Award, Users, Activity, BarChart, Globe2, ArrowRight, Sparkles } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// --- ANIMATED COUNTER ---
const AnimatedCounter = ({ from, to, suffix = "", prefix = "" }) => {
  const nodeRef = useRef(null);
  const inView = useInView(nodeRef, { once: true, margin: "-100px" });

  useEffect(() => {
    if (inView && nodeRef.current) {
      const controls = animate(from, to, {
        duration: 2.5,
        ease: [0.16, 1, 0.3, 1], // Custom smooth ease
        onUpdate(value) {
          if (nodeRef.current) {
            nodeRef.current.textContent = prefix + Math.round(value) + suffix;
          }
        },
      });
      return () => controls.stop();
    }
  }, [from, to, inView, suffix, prefix]);

  return <span ref={nodeRef}>{prefix}{from}{suffix}</span>;
};

// --- ADVANCED CUSTOM CURSOR ---
const CustomCursor = () => {
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  
  const springConfig = { damping: 25, stiffness: 400, mass: 0.5 };
  const cursorXSpring = useSpring(cursorX, springConfig);
  const cursorYSpring = useSpring(cursorY, springConfig);

  const trailSpringConfig = { damping: 30, stiffness: 150, mass: 0.8 };
  const trailX = useSpring(cursorX, trailSpringConfig);
  const trailY = useSpring(cursorY, trailSpringConfig);

  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    const moveCursor = (e) => {
      cursorX.set(e.clientX - 16);
      cursorY.set(e.clientY - 16);
    };
    
    const handleMouseOver = (e) => {
      if (e.target.closest('button') || e.target.closest('.interactive-card')) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    };

    window.addEventListener("mousemove", moveCursor);
    window.addEventListener("mouseover", handleMouseOver);
    
    return () => {
      window.removeEventListener("mousemove", moveCursor);
      window.removeEventListener("mouseover", handleMouseOver);
    };
  }, [cursorX, cursorY]);

  return (
    <>
      {/* Trailing blur */}
      <motion.div
        className="fixed top-0 left-0 w-8 h-8 rounded-full bg-brand-400/30 blur-[12px] pointer-events-none z-[90] hidden lg:flex items-center justify-center mix-blend-multiply"
        style={{ x: trailX, y: trailY }}
      />
      {/* Main cursor */}
      <motion.div
        className="fixed top-0 left-0 w-8 h-8 rounded-full border border-sky-400/50 bg-sky-100/20 backdrop-blur-sm pointer-events-none z-[100] hidden lg:flex items-center justify-center shadow-[0_0_20px_rgba(14,165,233,0.4)] transition-all duration-300"
        style={{
          x: cursorXSpring,
          y: cursorYSpring,
          scale: isHovering ? 1.8 : 1,
          backgroundColor: isHovering ? 'rgba(255,255,255,0.4)' : 'rgba(14,165,233,0.05)',
          borderColor: isHovering ? 'rgba(255,255,255,0.8)' : 'rgba(56,189,248,0.5)'
        }}
      >
        <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${isHovering ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,1)]' : 'bg-sky-500 shadow-[0_0_10px_rgba(14,165,233,1)]'}`} />
      </motion.div>
    </>
  );
};

// --- 3D TILT SPOTLIGHT CARD ---
const TiltSpotlightCard = ({ children, className }) => {
  const ref = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  
  const mouseXSpring = useSpring(x, { stiffness: 300, damping: 30 });
  const mouseYSpring = useSpring(y, { stiffness: 300, damping: 30 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["10deg", "-10deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-10deg", "10deg"]);

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Spotlight position
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    
    // 3D Tilt calculation
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    x.set(currentX / width - 0.5);
    y.set(currentY / height - 0.5);
  };

  const handleMouseEnter = () => setOpacity(1);
  const handleMouseLeave = () => {
    setOpacity(0);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformStyle: "preserve-3d",
        perspective: "1200px"
      }}
      className={`relative interactive-card group ${className}`}
    >
      <motion.div
        className="pointer-events-none absolute -inset-px opacity-0 transition duration-500 z-0 rounded-[inherit]"
        style={{
          opacity,
          background: `radial-gradient(800px circle at ${position.x}px ${position.y}px, rgba(255,255,255,0.8), transparent 40%)`,
          mixBlendMode: 'soft-light'
        }}
      />
      
      {/* 3D Content wrapper */}
      <div style={{ transform: "translateZ(30px)" }} className="relative z-10 h-full flex flex-col pointer-events-none">
        {children}
      </div>
    </motion.div>
  );
};

// --- 3D BACKGROUND COMPONENT ---
function BackgroundSpheres() {
  return (
    <div className="absolute inset-0 z-0 pointer-events-none opacity-80">
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[10, 10, 5]} intensity={2.5} color="#ffffff" />
        <directionalLight position={[-10, -10, -5]} intensity={1.5} color="#2563eb" />
        
        {/* Main large sphere */}
        <Float speed={2} rotationIntensity={0.5} floatIntensity={1.5}>
          <Sphere args={[1.5, 64, 64]} position={[-3.5, 1.5, -3]}>
            <MeshDistortMaterial color="#e0f2fe" envMapIntensity={1} clearcoat={1} clearcoatRoughness={0.1} metalness={0.1} roughness={0.1} distort={0.4} speed={1.5} transparent opacity={0.65} />
          </Sphere>
        </Float>
        
        {/* Right sphere */}
        <Float speed={1.5} rotationIntensity={0.8} floatIntensity={2}>
          <Sphere args={[1.1, 64, 64]} position={[4, -1, -2]}>
            <MeshDistortMaterial color="#ecfeff" envMapIntensity={1} clearcoat={1} clearcoatRoughness={0.1} metalness={0.1} roughness={0.1} distort={0.3} speed={2} transparent opacity={0.7} />
          </Sphere>
        </Float>

        {/* Small floating accents */}
        <Float speed={3} rotationIntensity={1.5} floatIntensity={2}>
          <Sphere args={[0.4, 32, 32]} position={[-2, -2.5, -1]}>
            <MeshDistortMaterial color="#bfdbfe" clearcoat={1} clearcoatRoughness={0.1} metalness={0.2} roughness={0.1} distort={0.2} speed={3} transparent opacity={0.8} />
          </Sphere>
        </Float>
        <Float speed={2.5} rotationIntensity={1} floatIntensity={1.5}>
          <Sphere args={[0.3, 32, 32]} position={[2.5, 2.5, 0]}>
            <MeshDistortMaterial color="#a5f3fc" clearcoat={1} clearcoatRoughness={0.1} metalness={0.2} roughness={0.1} distort={0.2} speed={2} transparent opacity={0.9} />
          </Sphere>
        </Float>
      </Canvas>
    </div>
  );
}

// --- MAGNETIC BUTTON ---
const MagneticButton = ({ children, className }) => {
  const ref = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouse = (e) => {
    const { clientX, clientY } = e;
    const { height, width, left, top } = ref.current.getBoundingClientRect();
    const middleX = clientX - (left + width / 2);
    const middleY = clientY - (top + height / 2);
    setPosition({ x: middleX * 0.2, y: middleY * 0.2 });
  };

  const reset = () => {
    setPosition({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 150, damping: 15, mass: 0.1 }}
      className={className}
    >
      {children}
    </motion.button>
  );
};

// --- DATA ---
const bentoItems = [
  {
    id: 1,
    value: 50,
    suffix: "+",
    titleText: " Hours of Learning",
    description: "Immerse yourself in comprehensive modules covering public policy frameworks and sustainable development goals.",
    icon: Activity,
    colSpan: "col-span-1 md:col-span-2 lg:col-span-2",
    rowSpan: "row-span-1",
    gradient: "from-brand-50/70 to-sky-50/70",
    iconColor: "text-brand-500",
    iconBg: "bg-brand-100",
    shadow: "shadow-[0_8px_30px_rgba(37,99,235,0.06)] hover:shadow-[0_20px_40px_rgba(37,99,235,0.12)]",
    borderColor: "group-hover:border-brand-300 border-white"
  },
  {
    id: 2,
    value: 100,
    suffix: "%",
    titleText: " Data Focus",
    description: "Master practical data science tools, statistical analysis, and AI for evidence-based policy solutions.",
    icon: BarChart,
    colSpan: "col-span-1 md:col-span-1 lg:col-span-1",
    rowSpan: "row-span-2",
    gradient: "from-sky-50/70 to-cyan-50/70",
    iconColor: "text-sky-500",
    iconBg: "bg-sky-100",
    shadow: "shadow-[0_8px_30px_rgba(14,165,233,0.06)] hover:shadow-[0_20px_40px_rgba(14,165,233,0.12)]",
    borderColor: "group-hover:border-sky-300 border-white"
  },
  {
    id: 3,
    value: 1,
    suffix: "",
    titleText: " Applied Capstone",
    description: "Execute a hands-on final project addressing a real-world challenge, guided by seasoned industry experts.",
    icon: BookOpen,
    colSpan: "col-span-1 md:col-span-1 lg:col-span-1",
    rowSpan: "row-span-1",
    gradient: "from-cyan-50/70 to-brand-50/70",
    iconColor: "text-cyan-500",
    iconBg: "bg-cyan-100",
    shadow: "shadow-[0_8px_30px_rgba(6,182,212,0.06)] hover:shadow-[0_20px_40px_rgba(6,182,212,0.12)]",
    borderColor: "group-hover:border-cyan-300 border-white"
  },
  {
    id: 4,
    value: 10,
    suffix: "k+",
    titleText: " Global Alumni",
    description: "Join a thriving global network of professionals and researchers driving meaningful public impact.",
    icon: Users,
    colSpan: "col-span-1 md:col-span-2 lg:col-span-2",
    rowSpan: "row-span-1",
    gradient: "from-indigo-50/70 to-brand-50/70",
    iconColor: "text-indigo-500",
    iconBg: "bg-indigo-100",
    shadow: "shadow-[0_8px_30px_rgba(99,102,241,0.06)] hover:shadow-[0_20px_40px_rgba(99,102,241,0.12)]",
    borderColor: "group-hover:border-indigo-300 border-white"
  },
  {
    id: 5,
    value: 50,
    suffix: "+",
    titleText: " Publications",
    description: "Gain opportunities to publish your policy papers and research findings in globally recognized journals.",
    icon: Globe2,
    colSpan: "col-span-1 md:col-span-1 lg:col-span-1",
    rowSpan: "row-span-1",
    gradient: "from-brand-50/70 to-indigo-50/70",
    iconColor: "text-brand-500",
    iconBg: "bg-brand-100",
    shadow: "shadow-[0_8px_30px_rgba(37,99,235,0.06)] hover:shadow-[0_20px_40px_rgba(37,99,235,0.12)]",
    borderColor: "group-hover:border-brand-300 border-white"
  },
  {
    id: 6,
    value: 120,
    suffix: "+",
    titleText: " Policy Experts",
    description: "Learn directly from an elite faculty of policymakers, data scientists, and international development leaders.",
    icon: Award,
    colSpan: "col-span-1 md:col-span-2 lg:col-span-2",
    rowSpan: "row-span-1",
    gradient: "from-sky-50/70 to-cyan-50/70",
    iconColor: "text-sky-500",
    iconBg: "bg-sky-100",
    shadow: "shadow-[0_8px_30px_rgba(14,165,233,0.06)] hover:shadow-[0_20px_40px_rgba(14,165,233,0.12)]",
    borderColor: "group-hover:border-sky-300 border-white"
  }
];

export default function AboutSection() {
  const sectionRef = useRef(null);
  const titleRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"]
  });

  // Parallax effects
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0]);

  // GSAP Animations
  useEffect(() => {
    let ctx = gsap.context(() => {
      // Timeline for the Bento Grid stagger reveal
      gsap.fromTo('.bento-wrapper', 
        { y: 100, opacity: 0, rotateX: 10, scale: 0.95 },
        {
          y: 0,
          opacity: 1,
          rotateX: 0,
          scale: 1,
          duration: 1.2,
          stagger: 0.15,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: '.bento-container',
            start: 'top 80%',
          }
        }
      );
      
      // Infinite ambient gradient movement
      gsap.to('.hero-text-gradient', {
        backgroundPosition: '200% center',
        duration: 8,
        repeat: -1,
        ease: 'none'
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative w-full min-h-screen bg-noise bg-white text-slate-800 font-sans selection:bg-brand-200/50 py-24 lg:py-32 overflow-hidden lg:cursor-none">
      
      <CustomCursor />

      {/* --- SVG WAVE DIVIDER (Top) --- */}
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-none z-0 rotate-180 opacity-30 pointer-events-none">
        <svg className="relative block w-full h-[60px]" data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" className="fill-brand-100"></path>
        </svg>
      </div>

      {/* 3D Background */}
      <BackgroundSpheres />

      {/* Ambient Gradient Lights */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.7, 0.4], rotate: [0, 90, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-10%] left-[-10%] w-[70vw] h-[70vw] rounded-full bg-brand-300/10 blur-[140px] pointer-events-none mix-blend-multiply" 
      />
      <motion.div 
        animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.6, 0.3], rotate: [0, -90, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-[-10%] right-[-10%] w-[70vw] h-[70vw] rounded-full bg-cyan-300/10 blur-[140px] pointer-events-none mix-blend-multiply" 
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
        
        {/* --- HEADER --- */}
        <motion.div 
          style={{ opacity, y: y1 }}
          className="text-center max-w-4xl mx-auto mb-24 lg:mb-40 flex flex-col items-center relative"
        >
          {/* Subtle floating glass blob behind header */}
          <motion.div 
            animate={{ y: [-10, 10, -10], x: [-5, 5, -5] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-10 left-10 w-32 h-32 bg-white/40 backdrop-blur-3xl rounded-full shadow-[0_8px_32px_rgba(37,99,235,0.05)] border border-white/60 pointer-events-none -z-10 hidden md:block"
          />

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="inline-flex items-center gap-3 px-6 py-2.5 rounded-full glass-panel mb-10 border border-brand-200/50 shadow-xl shadow-brand-500/10 hover:shadow-brand-500/20 transition-all duration-500 cursor-pointer group"
          >
            <Sparkles className="w-4 h-4 text-brand-500 group-hover:text-cyan-500 transition-colors" />
            <span className="text-sm font-bold tracking-[0.25em] uppercase text-brand-700 bg-clip-text">About IISPPR Academy</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
            className="text-5xl sm:text-7xl md:text-8xl font-extrabold mb-8 leading-[1.05] tracking-tighter text-slate-900 drop-shadow-sm"
          >
            International Institute of <br />
            <span className="hero-text-gradient text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-sky-400 to-cyan-500 bg-[length:200%_auto] inline-block pb-2">
              SDGs & Public Policy
            </span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
            className="text-xl md:text-3xl text-slate-500 leading-relaxed font-light max-w-4xl"
          >
            We offer a globally structured online program in Public Policy & Data Science, designed for students, professionals, and aspiring researchers to <span className="font-semibold text-slate-700">shape the future.</span>
          </motion.p>
        </motion.div>

        {/* --- BENTO GRID HIGHLIGHTS --- */}
        <div className="mb-32 bento-container relative z-20">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-extrabold mb-5 tracking-tight text-slate-900">Program Highlights</h2>
            <p className="text-xl text-slate-500 font-medium tracking-wide">A world-class approach to mastering policy & data.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-8 auto-rows-[280px] md:auto-rows-[250px]">
            {bentoItems.map((item) => (
              <div key={item.id} className={`bento-wrapper ${item.colSpan} ${item.rowSpan} perspective-[1200px]`}>
                <TiltSpotlightCard 
                  className={`w-full h-full rounded-[2.5rem] p-8 glass-panel flex flex-col border border-solid transition-all duration-700 ease-out bg-white/60 backdrop-blur-2xl ${item.borderColor} ${item.shadow}`}
                >
                  {/* Subtle internal gradient background */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-0 transition-opacity duration-700 group-hover:opacity-100 rounded-[2.5rem]`} />
                  
                  <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-slate-100 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:-translate-y-1 transition-all duration-500 relative overflow-hidden">
                    <div className={`absolute inset-0 ${item.iconBg} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                    <item.icon className={`w-7 h-7 relative z-10 ${item.iconColor}`} />
                  </div>
                  
                  <h3 className="text-3xl font-extrabold text-slate-800 mb-3 tracking-tight group-hover:text-slate-900 transition-colors">
                    <AnimatedCounter from={0} to={item.value} suffix={item.suffix} />
                    {item.titleText}
                  </h3>
                  
                  <p className="text-slate-500 font-medium leading-relaxed mt-auto pr-4 group-hover:text-slate-700 transition-colors">
                    {item.description}
                  </p>

                  <div className="absolute bottom-8 right-8 w-12 h-12 rounded-full bg-white shadow-md border border-slate-100 flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 group-hover:scale-110 transition-all duration-500 pointer-events-auto">
                     <ArrowRight className={`w-6 h-6 ${item.iconColor} -rotate-45 group-hover:rotate-0 transition-transform duration-500`} />
                  </div>
                </TiltSpotlightCard>
              </div>
            ))}
          </div>
        </div>

        {/* --- PREMIUM CTA --- */}
        <motion.div 
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="flex justify-center pb-24 relative z-20"
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-40 bg-brand-400/30 blur-[70px] rounded-full pointer-events-none z-0" />
          
          <MagneticButton className="interactive-card relative group px-12 py-6 bg-white border border-brand-200/80 text-brand-700 rounded-full font-extrabold text-xl shadow-[0_10px_40px_rgba(37,99,235,0.1)] hover:shadow-[0_20px_60px_rgba(37,99,235,0.2)] hover:border-brand-300 transition-all duration-700 z-10 flex items-center gap-4 overflow-hidden pointer-events-auto">
             <div className="absolute inset-0 bg-gradient-to-r from-brand-50 to-sky-100 opacity-0 group-hover:opacity-100 transition-opacity duration-700 z-0" />
             <span className="relative z-10 flex items-center gap-3 group-hover:text-brand-900 transition-colors tracking-wide">
                Apply for Fellowship
                <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform duration-500" />
             </span>
          </MagneticButton>
        </motion.div>

      </div>
    </section>
  );
}
