import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { App, Button, Card, Form, Input, Typography } from 'antd';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/contexts/AuthContext';

interface LoginFormValues {
  username: string;
  password: string;
}

export default function LoginPage() {
  const [form] = Form.useForm<LoginFormValues>();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { isAuthenticated, isRestoring, signIn } = useAuth();

  const handleFinish = async (values: LoginFormValues) => {
    try {
      await signIn(values);
      navigate('/');
    } catch {
      message.error('Invalid credentials');
    }
  };

  const handleSubmitClick = async () => {
    const values = await form.validateFields();
    await handleFinish(values);
  };

  if (!isRestoring && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="login-page">
      <Card className="login-card">
        <Typography.Title level={2}>Auto World</Typography.Title>
        <Typography.Paragraph>Factory Management System</Typography.Paragraph>
        <Form form={form} layout="vertical" onFinish={handleFinish}>
          <Form.Item name="username" label="Username" rules={[{ required: true }]}>
            <Input prefix={<UserOutlined />} autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true }]}>
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block onClick={handleSubmitClick}>
            Sign In
          </Button>
        </Form>
      </Card>
    </div>
  );
}
