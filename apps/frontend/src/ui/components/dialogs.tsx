import {
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
} from '@chakra-ui/react';
import React, { useEffect, useState } from 'react';

type Base = { isOpen: boolean; onClose: () => void; title: string };

function useSubmit(isOpen: boolean, onClose: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) setError('');
  }, [isOpen]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await action();
      onClose();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Something went wrong.',
      );
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}

export function PromptDialog({
  isOpen,
  onClose,
  title,
  label,
  initialValue = '',
  submitLabel,
  onSubmit,
}: Base & {
  label: string;
  initialValue?: string;
  submitLabel: string;
  onSubmit: (value: string) => Promise<unknown>;
}) {
  const [value, setValue] = useState(initialValue);
  const { busy, error, run } = useSubmit(isOpen, onClose);

  useEffect(() => {
    if (isOpen) setValue(initialValue);
  }, [isOpen, initialValue]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent
        as="form"
        mx="4"
        onSubmit={(event: React.FormEvent) => {
          event.preventDefault();
          if (value.trim()) void run(() => onSubmit(value.trim()));
        }}
      >
        <ModalHeader fontSize="lg">{title}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <FormControl isInvalid={Boolean(error)}>
            <FormLabel fontSize="sm">{label}</FormLabel>
            <Input
              autoFocus
              maxLength={80}
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
            <FormErrorMessage>{error}</FormErrorMessage>
          </FormControl>
        </ModalBody>
        <ModalFooter gap="3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            colorScheme="brand"
            isLoading={busy}
            isDisabled={!value.trim()}
          >
            {submitLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export function ConfirmDialog({
  isOpen,
  onClose,
  title,
  children,
  confirmLabel,
  onConfirm,
}: Base & {
  children: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
}) {
  const { busy, error, run } = useSubmit(isOpen, onClose);

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent mx="4">
        <ModalHeader fontSize="lg">{title}</ModalHeader>
        <ModalCloseButton />
        <ModalBody fontSize="sm">
          {children}
          {error ? (
            <Text color="red.400" mt="3" role="alert">
              {error}
            </Text>
          ) : null}
        </ModalBody>
        <ModalFooter gap="3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            colorScheme="red"
            isLoading={busy}
            onClick={() => void run(onConfirm)}
          >
            {confirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
