import { Layout, Typography } from 'antd';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

const { Content, Header } = Layout;

export default function AppLayout() {
  return (
    <Layout className="app-layout">
      <Sidebar />
      <Layout>
        <Header className="app-header">
          <Typography.Title level={4} className="app-header-title">
            Auto World
          </Typography.Title>
        </Header>
        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
