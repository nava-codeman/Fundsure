import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Head from 'next/head';
import { useAuth } from '../../contexts/AuthContext';
import { ngoAPI } from '../../services/api';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';
import axios from 'axios';
import { HiCurrencyDollar, HiClock, HiPlus, HiOfficeBuilding, HiHeart, HiBadgeCheck, HiPencil, HiTrash, HiX, HiDocumentText, HiXCircle } from 'react-icons/hi';

const statCard = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: (i) => ({
    opacity: 1, scale: 1,
    transition: { delay: i * 0.1, type: 'spring', stiffness: 200, damping: 18 },
  }),
};

const listItem = {
  hidden: { opacity: 0, y: 10 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.06, type: 'spring', stiffness: 200, damping: 25 },
  }),
};

export default function NGODashboard() {
  const { user } = useAuth();
  const [ngo, setNgo] = useState(null);
  const [donations, setDonations] = useState([]);
  const [fundRequests, setFundRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFundForm, setShowFundForm] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [deletingRequest, setDeletingRequest] = useState(null);
  const [fundForm, setFundForm] = useState({ title: '', description: '', amountNeeded: '', deadline: '' });
  const [submitting, setSubmitting] = useState(false);
  const [showNGOForm, setShowNGOForm] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [ngoForm, setNgoForm] = useState({
    name: '', description: '', mission: '',
    address: '', phone: '', website: '',
  });
  const [profileForm, setProfileForm] = useState({
    name: '', description: '', mission: '', address: '', phone: '', website: '',
  });
  const [registering, setRegistering] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [showDocuments, setShowDocuments] = useState(false);

  const loadDocuments = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/ngos/documents', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setDocuments(res.data.documents || []);
    } catch {}
  };

  const handleUpload = async (e) => {
    const files = e.target.files;
    if (!files.length) return;
    setUploading(true);
    try {
      const formData = new FormData();
      for (const f of files) formData.append('documents', f);
      await axios.post('http://localhost:5000/api/ngos/documents/upload', formData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Documents uploaded!');
      loadDocuments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const loadData = async () => {
    try {
      const res = await ngoAPI.getMyProfile();
      setNgo(res.data.ngo);
      setDonations(res.data.donations || []);
      setFundRequests(res.data.fundRequests || []);
    } catch { }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await ngoAPI.updateProfile(profileForm);
      toast.success('NGO profile updated!');
      setShowEditProfile(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRegisterNGO = async (e) => {
    e.preventDefault();
    setRegistering(true);
    try {
      await ngoAPI.register(ngoForm);
      toast.success('NGO profile submitted for approval!');
      setShowNGOForm(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setRegistering(false);
    }
  };

  const handleFundRequest = async (e) => {
    e.preventDefault();
    if (!fundForm.title || !fundForm.description || !fundForm.amountNeeded) {
      toast.error('Please fill all fields');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { ...fundForm, amountNeeded: parseFloat(fundForm.amountNeeded) };

      if (editingRequest) {
        await ngoAPI.updateFundRequest(editingRequest.id, payload);
        toast.success('Fund request updated!');
      } else {
        const res = await ngoAPI.submitFundRequest(payload);
        const status = res.data?.fundRequest?.status || 'pending';
        toast.success(`Fund request submitted! Status: ${status.charAt(0).toUpperCase() + status.slice(1)}`, { duration: 5000 });
      }

      setShowFundForm(false);
      setEditingRequest(null);
      setFundForm({ title: '', description: '', amountNeeded: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit fund request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (fr) => {
    setEditingRequest(fr);
    setFundForm({
      title: fr.title,
      description: fr.description,
      amountNeeded: String(fr.amountNeeded),
      deadline: fr.deadline || '',
    });
    setShowFundForm(true);
  };

  const handleDelete = async () => {
    if (!deletingRequest) return;
    try {
      await ngoAPI.deleteFundRequest(deletingRequest.id);
      toast.success('Fund request deleted');
      setDeletingRequest(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  if (loading) return <LoadingSpinner fullScreen text="Loading dashboard..." />;

  if (!ngo) {
    return (
      <ProtectedRoute roles={['ngo']}>
        <div className="min-h-screen flex flex-col bg-gray-50">
          <Navbar />
          <main className="flex-1 flex items-center justify-center px-4">
            <motion.div
              className="text-center max-w-md"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <HiOfficeBuilding className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h2 className="heading-lg text-2xl font-bold text-gray-900 mb-2">Register Your NGO</h2>
              <p className="text-gray-500 mb-6">Submit your NGO details for admin verification to start receiving funds.</p>
              <motion.button
                onClick={() => setShowNGOForm(true)}
                className="btn-primary"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                Register NGO
              </motion.button>
            </motion.div>
          </main>
          <Modal isOpen={showNGOForm} onClose={() => setShowNGOForm(false)} title="Register Your NGO">
            <form onSubmit={handleRegisterNGO} className="space-y-4">
              {[
                { label: 'NGO Name *', name: 'name', type: 'text' },
                { label: 'Description *', name: 'description', type: 'textarea' },
                { label: 'Mission', name: 'mission', type: 'textarea' },
              ].map(({ label, name, type }) => (
                <div key={name}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  {type === 'textarea' ? (
                    <textarea value={ngoForm[name]} onChange={(e) => setNgoForm({ ...ngoForm, [name]: e.target.value })}
                      className="input-field" rows={name === 'description' ? 3 : 2} required={name.includes('*')} />
                  ) : (
                    <input type="text" value={ngoForm[name]} onChange={(e) => setNgoForm({ ...ngoForm, [name]: e.target.value })}
                      className="input-field" required={name.includes('*')} />
                  )}
                </div>
              ))}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Phone', name: 'phone' },
                  { label: 'Website', name: 'website' },
                ].map(({ label, name }) => (
                  <div key={name}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                    <input type="text" value={ngoForm[name]} onChange={(e) => setNgoForm({ ...ngoForm, [name]: e.target.value })} className="input-field" />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input type="text" value={ngoForm.address} onChange={(e) => setNgoForm({ ...ngoForm, address: e.target.value })} className="input-field" />
              </div>
              <motion.button
                type="submit" disabled={registering} className="btn-primary w-full"
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
              >
                {registering ? 'Submitting...' : 'Submit for Approval'}
              </motion.button>
            </form>
          </Modal>
        </div>
      </ProtectedRoute>
    );
  }

  const totalDonations = donations.reduce((s, d) => s + d.amount, 0);
  const pendingRequests = fundRequests.filter((f) => f.status === 'pending').length;
  const approvedRequests = fundRequests.filter((f) => f.status === 'approved').length;
  const rejectedRequests = fundRequests.filter((f) => f.status === 'rejected').length;

  return (
    <ProtectedRoute roles={['ngo']}>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Head>
          <title>NGO Dashboard | FundSure</title>
          <meta name="description" content="Manage your NGO profile, fund requests, and view donations received on FundSure." />
        </Head>
        <Navbar />
        <main className="flex-1">
          <motion.div
            className="bg-white border-b border-gray-100"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="flex items-center justify-between">
                <div>
                  <motion.h1
                    className="heading-lg text-3xl font-bold text-gray-900"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    {ngo.name}
                  </motion.h1>
                  <motion.p
                    className="text-gray-500 mt-1"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    Status:{' '}
                    <span className={`font-medium ${
                      ngo.status === 'approved' ? 'text-accent-600' :
                      ngo.status === 'pending' || ngo.status === 'pending_verification' ? 'text-yellow-600' :
                      ngo.status === 'under_review' ? 'text-blue-600' : 'text-red-600'
                    }`}>
                      {ngo.status === 'pending_verification' ? 'Pending Verification' : ngo.status === 'under_review' ? 'Under Review' : ngo.status}
                    </span>
                  </motion.p>
                </div>
                <div className="flex items-center space-x-3">
                  <motion.button
                    onClick={() => { setShowDocuments(!showDocuments); if (!showDocuments) loadDocuments(); }}
                    className="btn-secondary flex items-center space-x-2"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.25 }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <HiDocumentText className="w-4 h-4" />
                    <span>Documents</span>
                  </motion.button>
                  <motion.button
                    onClick={() => { setProfileForm({ name: ngo.name, description: ngo.description, mission: ngo.mission || '', address: ngo.address || '', phone: ngo.phone || '', website: ngo.website || '' }); setShowEditProfile(true); }}
                    className="btn-secondary flex items-center space-x-2"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <HiPencil className="w-4 h-4" />
                    <span>Edit Profile</span>
                  </motion.button>
                  {ngo.status === 'approved' && (
                    <motion.button
                      onClick={() => { setEditingRequest(null); setFundForm({ title: '', description: '', amountNeeded: '' }); setShowFundForm(true); }}
                      className="btn-primary flex items-center space-x-2"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 }}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <HiPlus className="w-5 h-5" />
                      <span>New Fund Request</span>
                    </motion.button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <motion.div
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 mb-8"
              initial="hidden"
              animate="visible"
            >
              {[
                { label: 'Total Funds', value: `₹${totalDonations.toLocaleString()}`, icon: HiCurrencyDollar, bg: 'bg-accent-100', color: 'text-accent-600' },
                { label: 'Donations', value: donations.length, icon: HiHeart, bg: 'bg-primary-100', color: 'text-primary-600' },
                { label: 'Pending', value: pendingRequests, icon: HiClock, bg: 'bg-yellow-100', color: 'text-yellow-600' },
                { label: 'Approved', value: approvedRequests, icon: HiBadgeCheck, bg: 'bg-green-100', color: 'text-green-600' },
                { label: 'Rejected', value: rejectedRequests, icon: HiXCircle, bg: 'bg-red-100', color: 'text-red-600' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  className="glass-panel rounded-2xl"
                  variants={statCard}
                  custom={i}
                  whileHover={{ y: -3 }}
                >
                  <div className="flex items-center space-x-3">
                    <motion.div className={`p-3 rounded-xl ${stat.bg}`} whileHover={{ scale: 1.1 }}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </motion.div>
                    <div>
                      <p className="text-sm text-gray-500">{stat.label}</p>
                      <motion.p
                        className="stat-value text-2xl font-bold text-gray-900"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 200, delay: 0.3 + i * 0.1 }}
                      >
                        {stat.value}
                      </motion.p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {showDocuments && (
              <motion.div
                className="mb-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <h2 className="heading-md section-title mb-4">Verification Documents</h2>
                <p className="text-sm text-gray-500 mb-4">Upload registration certificates, tax exemption proofs, and other verification documents (PDF, JPG, PNG, DOC, DOCX — max 5MB each).</p>
                <label className="btn-primary inline-flex items-center space-x-2 cursor-pointer" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <HiPlus className="w-4 h-4" />
                  <span>{uploading ? 'Uploading...' : 'Upload Documents'}</span>
                  <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={handleUpload} className="hidden" disabled={uploading} />
                </label>
                {documents.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {documents.map((doc, i) => (
                      <div key={i} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2.5">
                        <div className="flex items-center space-x-3">
                          <HiDocumentText className="w-5 h-5 text-primary-500" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{doc.originalName}</p>
                            <p className="text-xs text-gray-500">{new Date(doc.uploadedAt).toLocaleDateString()} — {(doc.size / 1024).toFixed(1)} KB</p>
                          </div>
                        </div>
                        <a href={`http://localhost:5000/uploads/ngo-documents/${doc.filename}`} target="_blank" rel="noopener noreferrer"
                          className="text-sm text-primary-600 hover:text-primary-700 font-medium">View</a>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <h2 className="heading-md section-title">Fund Requests</h2>
                {fundRequests.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
                    <HiClock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No fund requests yet.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {fundRequests.map((fr, i) => (
                      <motion.div
                        key={fr.id}
                        className="card"
                        variants={listItem}
                        initial="hidden"
                        animate="visible"
                        custom={i}
                        whileHover={{ x: 3, borderColor: '#bfdbfe' }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-gray-900">{fr.title}</h3>
                          <div className="flex items-center space-x-2">
                            {fr.status !== 'approved' && (
                              <>
                                <motion.button onClick={() => handleEditClick(fr)}
                                  className="p-1.5 rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100"
                                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                                  title="Edit">
                                  <HiPencil className="w-3.5 h-3.5" />
                                </motion.button>
                                <motion.button onClick={() => setDeletingRequest(fr)}
                                  className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100"
                                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                                  title="Delete">
                                  <HiTrash className="w-3.5 h-3.5" />
                                </motion.button>
                              </>
                            )}
                            <span className={fr.status === 'approved' ? 'badge-approved' : fr.status === 'pending' ? 'badge-pending' : 'badge-rejected'}>
                              {fr.status}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{fr.description}</p>
                        {fr.deadline && (
                          <p className="text-xs text-gray-400 mb-1">
                            Deadline: {new Date(fr.deadline).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        )}
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-500">Raised: <span className="font-display font-semibold text-accent-600">₹{(fr.amountRaised || 0).toLocaleString()}</span></span>
                          <span className="text-gray-500">Goal: <span className="font-display font-semibold">₹{fr.amountNeeded?.toLocaleString()}</span></span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                          <motion.div
                            className="bg-accent-500 h-2 rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${fr.amountNeeded > 0 ? Math.min((fr.amountRaised / fr.amountNeeded) * 100, 100) : 0}%` }}
                            transition={{ duration: 1, delay: 0.3 + i * 0.05 }}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <h2 className="heading-md section-title">Recent Donations</h2>
                {donations.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
                    <HiHeart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No donations received yet.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {donations.slice(0, 10).map((d, i) => (
                      <motion.div
                        key={d.id}
                        className="card flex items-center justify-between"
                        variants={listItem}
                        initial="hidden"
                        animate="visible"
                        custom={i}
                        whileHover={{ x: 3, borderColor: '#d1fae5' }}
                      >
                        <div>
                          <p className="font-display font-medium text-gray-900">₹{d.amount.toLocaleString()}</p>
                          <p className="text-xs text-gray-500">{new Date(d.createdAt).toLocaleDateString()}</p>
                        </div>
                        <span className="badge-approved">Completed</span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </main>

        <Modal
          isOpen={showFundForm}
          onClose={() => { setShowFundForm(false); setEditingRequest(null); }}
          title={editingRequest ? 'Edit Fund Request' : 'New Fund Request'}
        >
          <form onSubmit={handleFundRequest} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input type="text" value={fundForm.title} onChange={(e) => setFundForm({ ...fundForm, title: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
              <textarea value={fundForm.description} onChange={(e) => setFundForm({ ...fundForm, description: e.target.value })} className="input-field" rows="3" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount Needed (₹) *</label>
              <input type="number" value={fundForm.amountNeeded} onChange={(e) => setFundForm({ ...fundForm, amountNeeded: e.target.value })} className="input-field" min="1" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deadline</label>
              <input type="date" value={fundForm.deadline ? fundForm.deadline.split('T')[0] : ''} onChange={(e) => setFundForm({ ...fundForm, deadline: e.target.value ? new Date(e.target.value).toISOString() : '' })} className="input-field" />
            </div>
            <motion.button type="submit" disabled={submitting} className="btn-primary w-full" whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
              {submitting ? 'Saving...' : editingRequest ? 'Update Fund Request' : 'Submit Fund Request'}
            </motion.button>
          </form>
        </Modal>

        <Modal isOpen={showEditProfile} onClose={() => setShowEditProfile(false)} title="Edit NGO Profile">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {[
              { label: 'NGO Name', name: 'name', type: 'text' },
              { label: 'Description', name: 'description', type: 'textarea' },
              { label: 'Mission', name: 'mission', type: 'textarea' },
            ].map(({ label, name, type }) => (
              <div key={name}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                {type === 'textarea' ? (
                  <textarea value={profileForm[name]} onChange={(e) => setProfileForm({ ...profileForm, [name]: e.target.value })}
                    className="input-field" rows={name === 'description' ? 3 : 2} />
                ) : (
                  <input type="text" value={profileForm[name]} onChange={(e) => setProfileForm({ ...profileForm, [name]: e.target.value })} className="input-field" />
                )}
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input type="text" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                <input type="text" value={profileForm.website} onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })} className="input-field" />
              </div>
            </div>
            <motion.button type="submit" disabled={savingProfile} className="btn-primary w-full"
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </motion.button>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={!!deletingRequest}
          onClose={() => setDeletingRequest(null)}
          onConfirm={handleDelete}
          title="Delete Fund Request"
          message="Are you sure? This action cannot be undone."
          confirmText="Delete"
          confirmClass="bg-red-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors"
        />
      </div>
    </ProtectedRoute>
  );
}
