import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/layout/card'

const meta = {
  title: 'UI/Card',
  component: Card,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>Card description text goes here.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm">
          This is the card content area. You can place any content here.
        </p>
      </CardContent>
    </Card>
  ),
}

export const WithFooter: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Confirm Deletion</CardTitle>
        <CardDescription>This action cannot be undone.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm">Are you sure you want to delete this item?</p>
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="outline" size="sm">
          Cancel
        </Button>
        <Button variant="destructive" size="sm">
          Delete
        </Button>
      </CardFooter>
    </Card>
  ),
}

export const Stat: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-4">
      {[
        { title: 'Total Users', value: '12,483', change: '+8.2%' },
        { title: 'Revenue', value: '$48,290', change: '+14.5%' },
        { title: 'Active Sessions', value: '1,024', change: '-2.1%' },
        { title: 'Bounce Rate', value: '32.4%', change: '-5.0%' },
      ].map((stat) => (
        <Card key={stat.title} className="w-44">
          <CardHeader className="pb-2">
            <CardDescription>{stat.title}</CardDescription>
            <CardTitle className="text-2xl">{stat.value}</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-xs font-medium ${
                stat.change.startsWith('+')
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-destructive'
              }`}
            >
              {stat.change} from last month
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  ),
}

export const Plain: Story = {
  render: () => (
    <Card className="w-80 p-6">
      <p className="font-medium">Simple card with custom padding</p>
      <p className="text-muted-foreground mt-1 text-sm">
        No sub-components needed for simple layouts.
      </p>
    </Card>
  ),
}
