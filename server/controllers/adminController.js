const db = require('../config/db');
const { paginate } = require('../middleware/pagination');

exports.getAllUsers = async (req, res) => {
  try {
    let users = await db.find('users', {});
    users = users.map(({ password, ...user }) => user);
    const result = paginate(users, req.query);
    res.status(200).json({ users: result.data, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users', error: error.message });
  }
};

exports.approveNGO = async (req, res) => {
  try {
    const { id } = req.params;
    const ngo = await db.findById('ngos', id);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    const updatedNGO = await db.update('ngos', id, { status: 'approved' });
    await db.update('users', ngo.userId, { status: 'approved' });

    res.status(200).json({ message: 'NGO approved successfully', ngo: updatedNGO });
  } catch (error) {
    res.status(500).json({ message: 'Failed to approve NGO', error: error.message });
  }
};

exports.verifyNGO = async (req, res) => {
  try {
    const { id } = req.params;
    const ngo = await db.findById('ngos', id);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }
    if (ngo.status !== 'pending' && ngo.status !== 'pending_verification') {
      return res.status(400).json({ message: 'NGO is not in a pending state' });
    }

    const updatedNGO = await db.update('ngos', id, { status: 'under_review' });
    res.status(200).json({ message: 'NGO documents under review', ngo: updatedNGO });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify NGO', error: error.message });
  }
};

exports.rejectNGO = async (req, res) => {
  try {
    const { id } = req.params;
    const ngo = await db.findById('ngos', id);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    const updatedNGO = await db.update('ngos', id, { status: 'rejected' });
    await db.update('users', ngo.userId, { status: 'rejected' });

    res.status(200).json({ message: 'NGO rejected', ngo: updatedNGO });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reject NGO', error: error.message });
  }
};

exports.getAllNGOs = async (req, res) => {
  try {
    const { status } = req.query;
    let ngos;
    if (status) {
      ngos = await db.find('ngos', { status });
    } else {
      ngos = await db.find('ngos', {});
    }

    for (let ngo of ngos) {
      const user = await db.findById('users', ngo.userId);
      ngo.userName = user ? user.name : 'Unknown';
      ngo.userEmail = user ? user.email : 'Unknown';
    }

    const result = paginate(ngos, req.query);
    res.status(200).json({ ngos: result.data, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch NGOs', error: error.message });
  }
};

exports.getAllFundRequests = async (req, res) => {
  try {
    const { status } = req.query;
    let fundRequests;
    if (status) {
      fundRequests = await db.find('fundRequests', { status });
    } else {
      fundRequests = await db.find('fundRequests', {});
    }

    fundRequests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    res.status(200).json({ fundRequests });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch fund requests', error: error.message });
  }
};

exports.reviewFundRequests = async (req, res) => {
  try {
    let fundRequests = await db.find('fundRequests', { status: 'pending' });
    fundRequests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    for (const fr of fundRequests) {
      const ngo = await db.findById('ngos', fr.ngoId);
      fr.ngoName = ngo ? ngo.name : 'Unknown';
    }

    res.status(200).json({ fundRequests });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch pending fund requests', error: error.message });
  }
};

exports.approveFundRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const fundRequest = await db.findById('fundRequests', id);
    if (!fundRequest) {
      return res.status(404).json({ message: 'Fund request not found' });
    }

    const updated = await db.update('fundRequests', id, { status: 'approved' });
    res.status(200).json({ message: 'Fund request approved', fundRequest: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to approve fund request', error: error.message });
  }
};

exports.rejectFundRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const fundRequest = await db.findById('fundRequests', id);
    if (!fundRequest) {
      return res.status(404).json({ message: 'Fund request not found' });
    }

    const updated = await db.update('fundRequests', id, { status: 'rejected' });
    res.status(200).json({ message: 'Fund request rejected', fundRequest: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reject fund request', error: error.message });
  }
};

exports.approveUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await db.findById('users', id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    await db.update('users', id, { status: 'approved' });
    const ngo = await db.findOne('ngos', { userId: id });
    if (ngo) {
      await db.update('ngos', ngo.id, { status: 'approved' });
    }
    res.status(200).json({ message: 'User approved' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to approve user', error: error.message });
  }
};

exports.rejectUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await db.findById('users', id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    await db.update('users', id, { status: 'rejected' });
    const ngo = await db.findOne('ngos', { userId: id });
    if (ngo) {
      await db.update('ngos', ngo.id, { status: 'rejected' });
    }
    res.status(200).json({ message: 'User rejected' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reject user', error: error.message });
  }
};

exports.getAllTransactions = async (req, res) => {
  try {
    let transactions = await db.find('transactions', {});
    transactions.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const result = paginate(transactions, req.query);
    res.status(200).json({ transactions: result.data, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch transactions', error: error.message });
  }
};

exports.deactivateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await db.findById('users', id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await db.update('users', id, { status: 'rejected' });
    res.status(200).json({ message: 'User deactivated' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to deactivate user', error: error.message });
  }
};

exports.activateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await db.findById('users', id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await db.update('users', id, { status: 'approved' });
    res.status(200).json({ message: 'User activated' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to activate user', error: error.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const validRoles = ['donor', 'ngo', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role. Must be donor, ngo, or admin.' });
    }

    const user = await db.findById('users', id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updated = await db.update('users', id, { role });
    const { password, ...safeUser } = updated;
    res.status(200).json({ message: 'User role updated', user: safeUser });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update user role', error: error.message });
  }
};

exports.generateReports = async (req, res) => {
  try {
    const { type } = req.query;
    const ngos = await db.find('ngos', {});
    const donations = await db.find('donations', {});
    const users = await db.find('users', {});
    const fundRequests = await db.find('fundRequests', {});

    const approvedNGOs = ngos.filter(n => n.status === 'approved');
    const pendingNGOs = ngos.filter(n => n.status === 'pending');
    const rejectedNGOs = ngos.filter(n => n.status === 'rejected');
    const totalFunds = donations.reduce((sum, d) => sum + d.amount, 0);
    const approvedFR = fundRequests.filter(f => f.status === 'approved');
    const pendingFR = fundRequests.filter(f => f.status === 'pending');
    const rejectedFR = fundRequests.filter(f => f.status === 'rejected');

    if (type === 'csv') {
      const header = 'Report Type,Created At,Total Users,Total NGOs,Approved NGOs,Pending NGOs,Rejected NGOs,Total Funds,Total Donations,Total Fund Requests,Approved FR,Pending FR,Rejected FR\n';
      const row = `Summary,${new Date().toISOString()},${users.length},${ngos.length},${approvedNGOs.length},${pendingNGOs.length},${rejectedNGOs.length},${totalFunds},${donations.length},${fundRequests.length},${approvedFR.length},${pendingFR.length},${rejectedFR.length}`;
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="fundsure-report.csv"');
      return res.send(header + row);
    }

    const ngoDistribution = {};
    for (const ngo of approvedNGOs) {
      const ngoDonations = donations.filter(d => d.ngoId === ngo.id);
      ngoDistribution[ngo.name] = ngoDonations.reduce((sum, d) => sum + d.amount, 0);
    }

    res.json({
      generatedAt: new Date().toISOString(),
      summary: {
        totalUsers: users.length,
        totalNGOs: ngos.length,
        approvedNGOs: approvedNGOs.length,
        pendingNGOs: pendingNGOs.length,
        rejectedNGOs: rejectedNGOs.length,
        totalFunds,
        totalDonations: donations.length,
        totalFundRequests: fundRequests.length,
        approvedFundRequests: approvedFR.length,
        pendingFundRequests: pendingFR.length,
        rejectedFundRequests: rejectedFR.length,
        donors: users.filter(u => u.role === 'donor').length,
        ngosRegistered: users.filter(u => u.role === 'ngo').length,
        admins: users.filter(u => u.role === 'admin').length,
      },
      ngoFundDistribution: Object.entries(ngoDistribution)
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount),
    });
  } catch (error) {
    console.error('Generate reports error:', error);
    res.status(500).json({ message: 'Failed to generate report', error: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const ngos = await db.find('ngos', {});
    const donations = await db.find('donations', {});
    const users = await db.find('users', {});
    const fundRequests = await db.find('fundRequests', {});

    const approvedNGOs = ngos.filter(n => n.status === 'approved');
    const pendingNGOs = ngos.filter(n => n.status === 'pending');
    const underReviewNGOs = ngos.filter(n => n.status === 'under_review');
    const totalFunds = donations.reduce((sum, d) => sum + d.amount, 0);

    const ngoFundDistribution = {};
    for (const ngo of approvedNGOs) {
      const ngoDonations = donations.filter(d => d.ngoId === ngo.id);
      ngoFundDistribution[ngo.name] = ngoDonations.reduce((sum, d) => sum + d.amount, 0);
    }

    const recentTransactions = [...donations]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 10);

    for (let t of recentTransactions) {
      const donor = await db.findById('users', t.donorId);
      t.donorName = donor ? donor.name : 'Anonymous';
      const ngo = await db.findById('ngos', t.ngoId);
      t.ngoName = ngo ? ngo.name : 'Unknown';
    }

    res.status(200).json({
      stats: {
        totalUsers: users.length,
        totalNGOs: ngos.length,
        approvedNGOs: approvedNGOs.length,
        pendingNGOs: pendingNGOs.length,
        underReviewNGOs: underReviewNGOs.length,
        totalFunds,
        totalDonations: donations.length,
        totalFundRequests: fundRequests.length,
        pendingFundRequests: fundRequests.filter(f => f.status === 'pending').length,
      },
      ngoFundDistribution: Object.entries(ngoFundDistribution)
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount),
      recentTransactions,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard stats', error: error.message });
  }
};
