import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import useStore, { WVEntity } from '../store';

export default function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const setEntities = useStore((s) => s.setEntities);

  useEffect(() => {
    const url = ((import.meta as any).env && (import.meta as any).env.VITE_API_URL) as string | undefined;
    const socket = io(url || window.location.origin, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('socket connected', socket.id);
    });

    socket.on('entities:init', (data: WVEntity[]) => {
      setEntities(Array.isArray(data) ? data : []);
    });

    socket.on('entities:update', (data: WVEntity[]) => {
      setEntities(Array.isArray(data) ? data : []);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [setEntities]);

  return socketRef.current;
}
