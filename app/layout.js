export const metadata = {
  title: 'Live Store Inventory',
  description: 'Order directly from WhatsApp',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, backgroundColor: '#f4f4f5', color: '#18181b' }}>
        {children}
      </body>
    </html>
  );
}
