import { SharedTicketView } from '@/components/tickets/shared-ticket-view';

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function SharedTicketPage({ params }: PageProps) {
  const { token } = await params;
  return <SharedTicketView token={token} />;
}
