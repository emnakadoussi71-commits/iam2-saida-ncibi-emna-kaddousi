import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

export interface NetworkStatus {
  isOnline: boolean;
  isChecking: boolean;
}

export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>({
    isOnline: true,
    isChecking: true,
  });

  useEffect(() => {
    let mounted = true;

    NetInfo.fetch()
      .then((state) => {
        if (!mounted) return;
        const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
        setStatus({ isOnline: connected, isChecking: false });
      })
      .catch(() => {
        if (!mounted) return;
        setStatus({ isOnline: true, isChecking: false });
      });

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (!mounted) return;
      const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
      setStatus({ isOnline: connected, isChecking: false });
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return status;
}
