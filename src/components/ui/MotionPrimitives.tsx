import React from 'react';
import { motion } from 'framer-motion';

export const HARDWARE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.8,
};

export const CARD_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 28,
};

export const RevealModule: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className = '', delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const HardwareCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    whileHover={{ y: -3 }}
    transition={CARD_SPRING}
    className={className}
  >
    {children}
  </motion.div>
);
