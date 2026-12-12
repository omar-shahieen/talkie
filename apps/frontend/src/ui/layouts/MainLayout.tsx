import React, { createContext, useContext, useEffect } from 'react';
import {
  Box,
  Drawer,
  DrawerContent,
  DrawerOverlay,
  Flex,
  useDisclosure,
} from '@chakra-ui/react';
import { useLocation } from 'react-router-dom';
import ServerRail from '../components/ServerRail';
import ChannelSidebar from '../components/ChannelSidebar';
import { WorkspaceProvider } from '../../app/workspace';

const NavContext = createContext<() => void>(() => {});

/** Opens the server and channel navigation on small screens. */
export const useOpenNav = () => useContext(NavContext);

export default function AppMainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { pathname } = useLocation();

  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  const nav = (
    <Flex h="100%">
      <ServerRail />
      <ChannelSidebar />
    </Flex>
  );

  return (
    <WorkspaceProvider>
      <NavContext.Provider value={onOpen}>
        <Flex h="100dvh" overflow="hidden">
          <Box display={{ base: 'none', md: 'block' }} flexShrink={0}>
            {nav}
          </Box>
          <Drawer isOpen={isOpen} onClose={onClose} placement="left">
            <DrawerOverlay />
            <DrawerContent maxW="312px">{nav}</DrawerContent>
          </Drawer>
          <Flex as="main" flex="1" minW={0} direction="column">
            {children}
          </Flex>
        </Flex>
      </NavContext.Provider>
    </WorkspaceProvider>
  );
}
