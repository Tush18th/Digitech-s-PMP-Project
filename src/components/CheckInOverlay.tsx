import { motion } from 'framer-motion';
import { LogIn, Clock, Shield, Loader2 } from 'lucide-react';
import { useAttendance } from '@/hooks/useAttendance';

export default function CheckInOverlay() {
  const { checkIn, isLoading } = useAttendance();

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-50 flex items-center justify-center bg-background"
      >
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ delay: 0.1, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center max-w-md px-8"
      >
        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6">
          <Clock className="w-8 h-8 text-primary" />
        </div>

        <h1 className="text-2xl font-heading font-bold text-foreground mb-2">
          Ready to start your day?
        </h1>
        <p className="text-muted-foreground text-sm mb-8 leading-relaxed">
          Check in to access your workspace. Your session time will be tracked for attendance records.
        </p>

        <motion.button
          onClick={checkIn}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex items-center gap-3 px-8 py-3 rounded-lg bg-primary text-primary-foreground font-heading font-semibold text-sm shadow-md hover:shadow-lg transition-shadow"
        >
          <LogIn className="w-4 h-4" />
          Check In
        </motion.button>

        <div className="flex items-center gap-4 mt-8 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3 h-3" />
            <span>Secure session</span>
          </div>
          <span>·</span>
          <span>Time logged automatically</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
