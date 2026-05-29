package com.attendance.service.impl;

import com.attendance.entity.Leave;
import com.attendance.vo.LeaveVO;
import com.attendance.mapper.LeaveMapper;
import com.attendance.service.LeaveService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LeaveServiceImpl extends ServiceImpl<LeaveMapper, Leave> implements LeaveService {
    @Override
    public List<LeaveVO> listLeaveWithEmp() {
        return baseMapper.listLeaveWithEmp();
    }
}