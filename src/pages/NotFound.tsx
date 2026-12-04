import { useNavigate } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Button, Card, EmptyState } from '@/components/ui/primitives'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <EmptyState
        icon={<Compass size={18} />}
        title="This page does not exist"
        description="The address may be mistyped, or the view may have moved."
        action={
          <Button variant="primary" onClick={() => navigate('/')}>
            Back to overview
          </Button>
        }
      />
    </Card>
  )
}
