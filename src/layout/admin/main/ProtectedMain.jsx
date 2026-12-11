import { useContext } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../sidebar/Sidebar'
import { useIsMobile } from '../../../utils/use-mobile'
import OfflineBanner from '../../../components/offline/OfflineBanner'
import InstallBanner from '../../../components/pwa/InstallBanner'
import ForcePasswordModal from '../../../components/ForcePasswordModal'
import { StateContext } from '../../../store'

const ProtectedMain = () => {
    const isMobile = useIsMobile()
    const { user } = useContext(StateContext)

    return (
        <div className={`h-screen overflow-hidden ${isMobile ? 'flex flex-col' : 'flex flex-row'}`}>
            <Sidebar />

            <main
                className={`flex-1 overflow-y-auto ${isMobile ? 'pt-16' : ''}`}
                style={{
                    backgroundImage: `url(${import.meta.env.BASE_URL}Group.png)`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundAttachment: 'local',
                }}
            >
                <OfflineBanner />
                <InstallBanner />
                <Outlet />
            </main>

            <ForcePasswordModal
                open={!!user?.is_first_login}
                required
                onClose={() => { }}
                onPasswordChanged={() => { }}
            />
        </div>
    )
}

export default ProtectedMain