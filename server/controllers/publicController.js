const db = require('../config/db');
const { paginate } = require('../middleware/pagination');

exports.getFundRequests = async (req, res) => {
  try {
    const { search, minAmount, maxAmount } = req.query;
    let fundRequests = await db.find('fundRequests', { status: 'approved' });

    if (search) {
      const q = search.toLowerCase();
      fundRequests = fundRequests.filter(fr =>
        fr.title.toLowerCase().includes(q) ||
        fr.description.toLowerCase().includes(q) ||
        (fr.ngoName && fr.ngoName.toLowerCase().includes(q))
      );
    }
    if (minAmount) {
      const min = parseFloat(minAmount);
      if (!isNaN(min)) fundRequests = fundRequests.filter(fr => fr.amountNeeded >= min);
    }
    if (maxAmount) {
      const max = parseFloat(maxAmount);
      if (!isNaN(max)) fundRequests = fundRequests.filter(fr => fr.amountNeeded <= max);
    }

    for (const fr of fundRequests) {
      const ngo = await db.findById('ngos', fr.ngoId);
      fr.ngoName = ngo ? ngo.name : 'Unknown';
    }

    fundRequests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const result = paginate(fundRequests, req.query);
    res.json({ fundRequests: result.data, pagination: result.pagination });
  } catch (error) {
    console.error('Public fund requests error:', error);
    res.status(500).json({ message: 'Failed to fetch fund requests', error: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const [ngos, donations, users] = await Promise.all([
      db.find('ngos', {}),
      db.find('donations', {}),
      db.find('users', {}),
    ]);

    const approvedNGOs = ngos.filter(n => n.status === 'approved');
    const totalFunds = donations.reduce((sum, d) => sum + d.amount, 0);
    const totalDonors = users.filter(u => u.role === 'donor' && u.status !== 'rejected').length;

    const recentDonations = [...donations]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5);

    for (const d of recentDonations) {
      const ngo = await db.findById('ngos', d.ngoId);
      d.ngoName = ngo ? ngo.name : 'Unknown';
      const donor = await db.findById('users', d.donorId);
      d.donorName = donor ? donor.name : 'Anonymous';
    }

    res.json({
      totalNGOs: approvedNGOs.length,
      totalFunds,
      totalDonors,
      recentDonations,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Public dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard stats', error: error.message });
  }
};
