import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { App, Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/contexts/AuthContext';
import { notifyApiError } from '../../../shared/utils/apiErrors';

interface LoginFormValues {
  username: string;
  password: string;
}

export default function LoginPage() {
  const [form] = Form.useForm<LoginFormValues>();
  const navigate = useNavigate();
  const { notification } = App.useApp();
  const { isAuthenticated, isRestoring, signIn } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFinish = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      await signIn(values);
      navigate('/');
    } catch (error) {
      notifyApiError(notification, error);
    } finally {
      setIsSubmitting(false);
    }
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
          <Button type="primary" htmlType="submit" block loading={isSubmitting}>
            Sign In
          </Button>
        </Form>
      </Card>
    </div>
  );
}
