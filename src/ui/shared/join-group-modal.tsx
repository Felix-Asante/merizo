import { JoinGroupForm } from "./join-group-form";
import { Modal } from "./modal";

export function JoinGroupModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Join with a code">
      <JoinGroupForm />
    </Modal>
  );
}
