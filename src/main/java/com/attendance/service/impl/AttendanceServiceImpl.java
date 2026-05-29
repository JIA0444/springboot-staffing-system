package com.attendance.service.impl;

import com.attendance.entity.Attendance;
import com.attendance.vo.AttendanceVO;
import com.attendance.mapper.AttendanceMapper;
import com.attendance.service.AttendanceService;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AttendanceServiceImpl extends ServiceImpl<AttendanceMapper, Attendance> implements AttendanceService {
    @Override
    public List<AttendanceVO> listAttendanceWithEmp() {
        return baseMapper.listAttendanceWithEmp();
    }

    @Override
    public IPage<AttendanceVO> pageAttendanceWithEmp(Page<AttendanceVO> page) {
        return baseMapper.pageAttendanceWithEmp(page);
    }
}