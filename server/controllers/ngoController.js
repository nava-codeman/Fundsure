const db = require('../config/db');
const path = require('path');
const { paginate } = require('../middleware/pagination');

exports.registerNGO = async (req, res) => {
  try {
    const userId = req.userId;
    const { name, description, mission, address, phone, website } = req.body;

    const existingNGO = await db.findOne('ngos', { userId });
    if (existingNGO) {
      return res.status(400).json({ message: 'You have already registered an NGO profile' });
    }

    const allNgos = await db.find('ngos', {});
    const year = new Date().getFullYear();
    const regNumber = `FS-NGO-${year}-${String(allNgos.length + 1).padStart(5, '0')}`;

    const ngo = await db.create('ngos', {
      userId,
      name,
      description,
      mission: mission || '',
      registrationNumber: regNumber,
      address: address || '',
      phone: phone || '',
      website: website || '',
      status: 'pending',
      totalFunds: 0,
    });

    res.status(201).json({ message: 'NGO registered successfully. Pending admin approval.', ngo });
  } catch (error) {
    console.error('NGO registration error:', error);
    res.status(500).json({ message: 'NGO registration failed', error: error.message });
  }
};

exports.getAllNGOs = async (req, res) => {
  try {
    const { status, search } = req.query;
    let filter = {};

    if (status) {
      filter.status = status;
    } else {
      filter.status = 'approved';
    }

    let ngos = await db.find('ngos', filter);

    if (search) {
      const searchLower = search.toLowerCase();
      ngos = ngos.filter(ngo =>
        ngo.name.toLowerCase().includes(searchLower) ||
        ngo.description.toLowerCase().includes(searchLower) ||
        ngo.mission.toLowerCase().includes(searchLower)
      );
    }

    for (let ngo of ngos) {
      const user = await db.findById('users', ngo.userId);
      ngo.userName = user ? user.name : 'Unknown';
    }

    const result = paginate(ngos, req.query);
    res.status(200).json({ ngos: result.data, pagination: result.pagination });
  } catch (error) {
    console.error('Get NGOs error:', error);
    res.status(500).json({ message: 'Failed to fetch NGOs', error: error.message });
  }
};

exports.getMyNGO = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    const donations = await db.find('donations', { ngoId: ngo.id });
    const fundRequests = await db.find('fundRequests', { ngoId: ngo.id });

    res.status(200).json({ ngo, donations, fundRequests });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch NGO', error: error.message });
  }
};

exports.getNGOById = async (req, res) => {
  try {
    const ngo = await db.findById('ngos', req.params.id);
    if (!ngo) {
      return res.status(404).json({ message: 'NGO not found' });
    }

    const user = await db.findById('users', ngo.userId);
    const fundRequests = await db.find('fundRequests', { ngoId: ngo.id, status: 'approved' });

    res.status(200).json({ ngo, user: user ? { name: user.name, email: user.email } : null, fundRequests });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch NGO', error: error.message });
  }
};

exports.submitFundRequest = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found. Please register your NGO first.' });
    }
    if (ngo.status !== 'approved') {
      return res.status(403).json({ message: 'Your NGO is not yet approved by admin.' });
    }

    const docs = ngo.documents || [];
    if (docs.length === 0) {
      return res.status(400).json({ message: 'Please upload verification documents before creating a fund request.' });
    }

    const { title, description, amountNeeded, deadline } = req.body;

    const fundRequest = await db.create('fundRequests', {
      ngoId: ngo.id,
      ngoName: ngo.name,
      title,
      description,
      amountNeeded: parseFloat(amountNeeded),
      amountRaised: 0,
      deadline: deadline || null,
      status: 'pending',
    });

    await db.create('transactions', {
      type: 'fund_request',
      amount: parseFloat(amountNeeded),
      ngoId: ngo.id,
      ngoName: ngo.name,
      description: `New fund request: ${title}`,
      status: 'pending',
    });

    res.status(201).json({ message: 'Fund request submitted successfully. Pending admin approval.', fundRequest });
  } catch (error) {
    console.error('Fund request error:', error);
    res.status(500).json({ message: 'Failed to submit fund request', error: error.message });
  }
};

exports.getMyFundRequests = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found' });
    }

    const fundRequests = await db.find('fundRequests', { ngoId: ngo.id });
    fundRequests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    res.status(200).json({ fundRequests });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch fund requests', error: error.message });
  }
};

exports.updateNGOProfile = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) return res.status(404).json({ message: 'NGO profile not found' });

    const { name, description, mission, address, phone, website } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (description) updates.description = description;
    if (mission !== undefined) updates.mission = mission;
    if (address !== undefined) updates.address = address;
    if (phone !== undefined) updates.phone = phone;
    if (website !== undefined) updates.website = website;

    const updated = await db.update('ngos', ngo.id, updates);
    res.status(200).json({ message: 'NGO profile updated', ngo: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update NGO profile', error: error.message });
  }
};

exports.updateFundRequest = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) return res.status(404).json({ message: 'NGO profile not found' });

    const fundRequest = await db.findById('fundRequests', req.params.id);
    if (!fundRequest) return res.status(404).json({ message: 'Fund request not found' });
    if (fundRequest.ngoId !== ngo.id) return res.status(403).json({ message: 'Unauthorized' });
    if (fundRequest.status === 'approved') return res.status(400).json({ message: 'Cannot edit an approved fund request' });

    const { title, description, amountNeeded, deadline } = req.body;
    const updates = {};
    if (title) updates.title = title;
    if (description) updates.description = description;
    if (amountNeeded) updates.amountNeeded = parseFloat(amountNeeded);
    if (deadline) updates.deadline = deadline;

    const updated = await db.update('fundRequests', fundRequest.id, updates);
    res.status(200).json({ message: 'Fund request updated', fundRequest: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update fund request', error: error.message });
  }
};

exports.uploadDocuments = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) return res.status(404).json({ message: 'NGO profile not found' });

    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const docs = files.map(f => ({
      filename: f.filename,
      originalName: f.originalname,
      size: f.size,
      mimetype: f.mimetype,
      uploadedAt: new Date().toISOString(),
    }));

    const existing = ngo.documents || [];
    const allDocs = [...existing, ...docs];
    const statusUpdate = ngo.status === 'pending' ? 'pending_verification' : ngo.status;
    await db.update('ngos', ngo.id, { documents: allDocs, status: statusUpdate });

    res.status(200).json({ message: `${docs.length} document(s) uploaded`, documents: allDocs });
  } catch (error) {
    console.error('Document upload error:', error);
    res.status(500).json({ message: 'Failed to upload documents', error: error.message });
  }
};

exports.getMyDocuments = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) return res.status(404).json({ message: 'NGO profile not found' });
    res.status(200).json({ documents: ngo.documents || [] });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch documents', error: error.message });
  }
};

exports.deleteFundRequest = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) return res.status(404).json({ message: 'NGO profile not found' });

    const fundRequest = await db.findById('fundRequests', req.params.id);
    if (!fundRequest) return res.status(404).json({ message: 'Fund request not found' });
    if (fundRequest.ngoId !== ngo.id) return res.status(403).json({ message: 'Unauthorized' });
    if (fundRequest.status === 'approved') return res.status(400).json({ message: 'Cannot delete an approved fund request' });

    await db.delete('fundRequests', fundRequest.id);
    res.status(200).json({ message: 'Fund request deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete fund request', error: error.message });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) return res.status(404).json({ message: 'NGO profile not found' });

    const fundRequests = await db.find('fundRequests', { ngoId: ngo.id });
    const donations = await db.find('donations', { ngoId: ngo.id });
    const totalRequests = fundRequests.length;
    const approvedRequests = fundRequests.filter(fr => fr.status === 'approved').length;
    const pendingRequests = fundRequests.filter(fr => fr.status === 'pending').length;
    const rejectedRequests = fundRequests.filter(fr => fr.status === 'rejected').length;
    const totalFundsReceived = donations.reduce((sum, d) => sum + d.amount, 0);

    res.status(200).json({
      ngo,
      stats: {
        totalRequests,
        approvedRequests,
        pendingRequests,
        rejectedRequests,
        totalFundsReceived,
      },
      fundRequests,
      donations,
    });
  } catch (error) {
    console.error('NGO dashboard error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard', error: error.message });
  }
};

exports.trackRequestStatus = async (req, res) => {
  try {
    const ngo = await db.findOne('ngos', { userId: req.userId });
    if (!ngo) return res.status(404).json({ message: 'NGO profile not found' });

    const fundRequests = await db.find('fundRequests', { ngoId: ngo.id });
    const statusCounts = {
      total: fundRequests.length,
      pending: fundRequests.filter(fr => fr.status === 'pending').length,
      approved: fundRequests.filter(fr => fr.status === 'approved').length,
      rejected: fundRequests.filter(fr => fr.status === 'rejected').length,
    };

    res.status(200).json({ statusCounts, fundRequests });
  } catch (error) {
    console.error('Track request status error:', error);
    res.status(500).json({ message: 'Failed to track request status', error: error.message });
  }
};
